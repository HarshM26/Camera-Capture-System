FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    build-essential \
    cmake \
    pkg-config \
    libopencv-dev \
    libavcodec-dev \
    libavformat-dev \
    libswscale-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY camera_ingest.cpp /app/

RUN echo 'cmake_minimum_required(VERSION 3.10)\n\
project(CameraIngest)\n\
set(CMAKE_CXX_STANDARD 14)\n\
find_package(OpenCV REQUIRED)\n\
include_directories(${OpenCV_INCLUDE_DIRS})\n\
add_executable(camera_ingest camera_ingest.cpp)\n\
target_link_libraries(camera_ingest ${OpenCV_LIBS} pthread)' > CMakeLists.txt

RUN mkdir build && cd build && \
    cmake .. && \
    make && \
    cp camera_ingest /usr/local/bin/

RUN mkdir -p /app/frames

ENV RTSP_URL="rtsp://192.168.25.114:8554/mystream"
ENV OUTPUT_DIR="/app/frames"
ENV FRAME_INTERVAL="1"

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD test -n "$(find /app/frames -name '*.jpg' -mmin -2)" || exit 1

CMD ["/usr/local/bin/camera_ingest"]
