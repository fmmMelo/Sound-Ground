#pragma once
#include "Bank.hpp"
#include <cstdio>
#include <string>
#ifdef _WIN32
#include <windows.h>
#endif

namespace sg {
#ifdef _WIN32
inline std::wstring wide(const char* path) {
    int n=MultiByteToWideChar(CP_UTF8,0,path,-1,nullptr,0);
    std::wstring w(n,0);
    if(n) MultiByteToWideChar(CP_UTF8,0,path,-1,&w[0],n);
    return w;
}
#endif
inline bool writeWave(const char* path,const Clip& clip) {
#ifdef _WIN32
    FILE* file=_wfopen(wide(path).c_str(),L"wb");
#else
    FILE* file=std::fopen(path,"wb");
#endif
    if(!file) return false;
    auto put=[file](uint32_t x,int n) {
        while(n-->0) { std::fputc(x&255,file); x>>=8; }
    };
    uint32_t size=clip.size()*6;
    std::fputs("RIFF",file); put(size+36,4); std::fputs("WAVEfmt ",file);
    put(16,4); put(1,2); put(2,2); put(rate,4); put(rate*6,4); put(6,2); put(24,2);
    std::fputs("data",file); put(size,4);
    for(auto& frame:clip) for(float x:frame)
        put(int32_t(std::round(std::max(-1.f,std::min(x,1.f))*8388607)),3);
    bool ok=!std::ferror(file);
    return std::fclose(file)==0 && ok;
}
}
