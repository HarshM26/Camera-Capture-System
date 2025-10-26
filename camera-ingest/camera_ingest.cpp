#include <opencv2/opencv.hpp>
#include <iostream>
#include <fstream>
#include <string>
#include <ctime>
#include <sys/stat.h>
#include <chrono>
#include <iomanip>
#include <sstream>
#include <csignal>
#include <atomic>
#include <thread>
#include <chrono>
std::atomic<bool> running(true);

void signalHandler(int signum) {
    std::cout << "\nInterrupt signal (" << signum << ") received. Shutting down...\n";
    running = false;
}

std::string getCurrentTimestamp() {
    auto now = std::chrono::system_clock::now();
    auto time = std::chrono::system_clock::to_time_t(now);
    auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(
        now.time_since_epoch()) % 1000;
    
    std::stringstream ss;
    ss << std::put_time(std::localtime(&time), "%Y%m%d_%H%M%S");
    ss << "_" << std::setfill('0') << std::setw(3) << ms.count();
    return ss.str();
}

bool createDirectory(const std::string& path) {
    struct stat info;
    if (stat(path.c_str(), &info) != 0) {
        return mkdir(path.c_str(), 0755) == 0;
    }
    return true;
}

int main(int argc, char** argv) {
    std::string rtspUrl = "rtsp://192.168.25.114:8554/mystream";
    std::string outputDir = "/app/frames";
    int frameInterval = 1;
    int jpegQuality = 90;
    
    if (const char* env_url = std::getenv("RTSP_URL")) {
        rtspUrl = env_url;
    }
    if (const char* env_dir = std::getenv("OUTPUT_DIR")) {
        outputDir = env_dir;
    }
    if (const char* env_interval = std::getenv("FRAME_INTERVAL")) {
        frameInterval = std::stoi(env_interval);
    }
    
    std::cout << "Camera Ingest Service Starting..." << std::endl;
    std::cout << "RTSP URL: " << rtspUrl << std::endl;
    std::cout << "Output Directory: " << outputDir << std::endl;
    
    signal(SIGINT, signalHandler);
    signal(SIGTERM, signalHandler);
    
    if (!createDirectory(outputDir)) {
        std::cerr << "Failed to create output directory: " << outputDir << std::endl;
        return 1;
    }
    
    cv::VideoCapture cap;
    int reconnectAttempts = 0;
    const int maxReconnectAttempts = 5;
    
    while (running && reconnectAttempts < maxReconnectAttempts) {
        std::cout << "Attempting to connect to camera..." << std::endl;
        cap.open(rtspUrl, cv::CAP_FFMPEG);
        
        if (cap.isOpened()) {
            std::cout << "Successfully connected to camera!" << std::endl;
            break;
        }
        
        reconnectAttempts++;
        std::cerr << "Failed to open RTSP stream. Attempt " << reconnectAttempts 
                  << "/" << maxReconnectAttempts << std::endl;
        std::this_thread::sleep_for(std::chrono::seconds(2));
    }
    
    if (!cap.isOpened()) {
        std::cerr << "Could not connect to camera." << std::endl;
        return 1;
    }
    
    cap.set(cv::CAP_PROP_BUFFERSIZE, 1);
    
    cv::Mat frame;
    int frameCount = 0;
    int savedFrames = 0;
    std::vector<int> compressionParams;
    compressionParams.push_back(cv::IMWRITE_JPEG_QUALITY);
    compressionParams.push_back(jpegQuality);
    
    std::cout << "Starting frame capture..." << std::endl;
    
    while (running) {
        bool ret = cap.read(frame);
        
        if (!ret || frame.empty()) {
            std::cerr << "Failed to read frame. Reconnecting..." << std::endl;
            cap.release();
            std::this_thread::sleep_for(std::chrono::seconds(1));
            cap.open(rtspUrl, cv::CAP_FFMPEG);
            if (!cap.isOpened()) {
                std::this_thread::sleep_for(std::chrono::seconds(2));
                continue;
            }
            cap.set(cv::CAP_PROP_BUFFERSIZE, 1);
            continue;
        }
        
        frameCount++;
        
        if (frameCount % frameInterval == 0) {
            std::string timestamp = getCurrentTimestamp();
            std::string filename = outputDir + "/frame_" + timestamp + ".jpg";
            
            if (cv::imwrite(filename, frame, compressionParams)) {
                savedFrames++;
                if (savedFrames % 100 == 0) {
                    std::cout << "Saved " << savedFrames << " frames." << std::endl;
                }
            }
        }
        
        std::this_thread::sleep_for(std::chrono::milliseconds(10));
    }
    
    cap.release();
    std::cout << "Service stopped. Total frames: " << savedFrames << std::endl;
    return 0;
}
