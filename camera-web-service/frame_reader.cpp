#include <opencv2/opencv.hpp>
#include <iostream>
#include <fstream>
#include <string>
#include <filesystem>
#include <thread>
#include <chrono>
#include <vector>
#include <algorithm>
#include <ctime>
#include <sys/stat.h>

namespace fs = std::filesystem;

std::string getLatestFrame(const std::string& directory) {
    std::vector<fs::directory_entry> files;
    
    try {
        for (const auto& entry : fs::directory_iterator(directory)) {
            if (entry.path().extension() == ".jpg") {
                files.push_back(entry);
            }
        }
    } catch (const std::exception& e) {
        std::cerr << "Error reading directory: " << e.what() << std::endl;
        return "";
    }
    
    if (files.empty()) {
        return "";
    }
    
    std::sort(files.begin(), files.end(), 
              [](const fs::directory_entry& a, const fs::directory_entry& b) {
                  return fs::last_write_time(a) > fs::last_write_time(b);
              });
    
    return files[0].path().string();
}

bool copyFile(const std::string& source, const std::string& dest) {
    try {
        fs::copy_file(source, dest, fs::copy_options::overwrite_existing);
        return true;
    } catch (const std::exception& e) {
        std::cerr << "Error copying file: " << e.what() << std::endl;
        return false;
    }
}

int getFileCount(const std::string& directory) {
    int count = 0;
    try {
        for (const auto& entry : fs::directory_iterator(directory)) {
            if (entry.path().extension() == ".jpg") {
                count++;
            }
        }
    } catch (const std::exception& e) {
        std::cerr << "Error counting files: " << e.what() << std::endl;
    }
    return count;
}

void writeMetadata(const std::string& metaFile, const std::string& framePath, int totalFrames) {
    std::ofstream meta(metaFile);
    if (meta.is_open()) {
        auto now = std::chrono::system_clock::now();
        auto time = std::chrono::system_clock::to_time_t(now);
        
        meta << "{\n";
        meta << "  \"latest_frame\": \"" << framePath << "\",\n";
        meta << "  \"total_frames\": " << totalFrames << ",\n";
        meta << "  \"timestamp\": \"" << std::ctime(&time) << "\",\n";
        meta << "  \"active_node\": \"" << (getenv("NODE_NAME") ? getenv("NODE_NAME") : "unknown") << "\"\n";
        meta << "}\n";
        meta.close();
    }
}

int main() {
    std::string framesDir = "/app/frames";
    std::string webDir = "/app/web/latest";
    std::string metaFile = webDir + "/metadata.json";
    
    if (const char* env_frames = std::getenv("FRAMES_DIR")) {
        framesDir = env_frames;
    }
    if (const char* env_web = std::getenv("WEB_DIR")) {
        webDir = env_web;
    }
    
    std::cout << "Frame Reader Service Starting..." << std::endl;
    std::cout << "Frames Directory: " << framesDir << std::endl;
    std::cout << "Web Directory: " << webDir << std::endl;
    
    fs::create_directories(webDir);
    
    int updateCount = 0;
    
    while (true) {
        std::string latestFrame = getLatestFrame(framesDir);
        
        if (!latestFrame.empty()) {
            std::string destFrame = webDir + "/current_frame.jpg";
            
            if (copyFile(latestFrame, destFrame)) {
                int totalFrames = getFileCount(framesDir);
                writeMetadata(metaFile, latestFrame, totalFrames);
                
                updateCount++;
                if (updateCount % 10 == 0) {
                    std::cout << "Updated frame #" << updateCount 
                              << " (Total: " << totalFrames << ")" << std::endl;
                }
            }
        } else {
            std::cout << "No frames found yet..." << std::endl;
        }
        
        std::this_thread::sleep_for(std::chrono::milliseconds(500));
    }
    
    return 0;
}
