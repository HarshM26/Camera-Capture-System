cmake_minimum_required(VERSION 3.10)
project(frame_reader)

set(CMAKE_CXX_STANDARD 17)

find_package(OpenCV REQUIRED)
include_directories(${OpenCV_INCLUDE_DIRS})

add_executable(frame_reader frame_reader.cpp)
target_link_libraries(frame_reader ${OpenCV_LIBS})

