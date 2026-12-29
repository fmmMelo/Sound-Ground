#include "../Wav.hpp"
int main() {
    using namespace sg;
    for(int i=0;i<groups*variants;++i) {
        std::string path=std::string("dist/SFX/")+categories[i/variants]+" - "+sounds[i].name+".wav";
        if(!writeWave(path.c_str(),generate(i))) return 1;
    }
}
