#pragma once
#include <array>
#include <vector>
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace sg {
using Frame = std::array<float,2>;
using Clip = std::vector<Frame>;
constexpr int rate=48000, groups=6, variants=5;
constexpr const char* categories[]={"Impacts","Whooshes","Risers","Drops","Textures","Interface"};
struct Sound { const char* name; float seconds; };
constexpr Sound sounds[]={
    {"Titan",2.4f},{"Vault door",1.4f},{"Deep pulse",3.2f},{"Fracture",1.8f},{"Iron strike",2.1f},
    {"Slipstream",1.3f},{"Whip",.42f},{"Jet wash",2.5f},{"Silk",.9f},{"Pass by",1.8f},
    {"Ignition",3.f},{"Pressure",5.f},{"Static lift",2.f},{"Accelerator",4.f},{"Hyperdrive",6.f},
    {"Freefall",2.7f},{"Power down",1.1f},{"Sub dive",3.8f},{"Tape stop",.8f},{"Downpour",4.f},
    {"Cold wind",6.f},{"Vinyl dust",5.f},{"Engine room",6.f},{"Rain glass",5.f},{"Data stream",3.f},
    {"Focus",.25f},{"Switch",.18f},{"Confirm",.46f},{"Scan",.7f},{"Bubble",.3f}
};
static_assert(sizeof(sounds)/sizeof(Sound)==groups*variants,"Incomplete library");
struct Noise {
    uint32_t state;
    float low=0,mid=0,slow=0;
    explicit Noise(uint32_t seed):state(seed) {}
    float next() {
        state^=state<<13; state^=state>>17; state^=state<<5;
        float n=state/2147483648.f-1;
        slow+=.006f*(n-slow);
        low+=.07f*(n-low);
        mid+=.32f*(n-mid);
        return n;
    }
};

// Deterministic stereo synthesis for the offline sound bank.
inline Clip generate(int id) {
    int family=id/variants, v=id%variants;
    Clip clip(size_t(std::lround(sounds[id].seconds*rate)));
    Noise noise[]={Noise(73271+id*991),Noise(19337+id*383)};
    double phase=0,phase2=0;
    float peak=.0001f, grains[2]={}, dc[2]={};
    constexpr double tau=6.283185307179586;
    for(size_t i=0;i<clip.size();++i) {
        float t=float(i)/rate, u=float(i)/clip.size();
        float center=.38f+.06f*v;
        float d=u-center, env=std::exp(-std::abs(d)*(d<0 ? 10 : 6));
        float freq=0;
        switch(family) {
            case 0: freq=36+v*7+160*std::exp(-t*39); break;
            case 1: freq=(130+v*45)*(1-.55f*std::tanh(10*d)); break;
            case 2: freq=(35+v*6)*std::exp2(u*(3+v*.6f)); break;
            case 3: freq=(v==2 ? 140 : 520+v*90)*std::exp2(-5*u); break;
            case 4: freq=49+.7f*std::sin(3*t); break;
            case 5: freq=420+v*210+(v==4 ? 3000*t : 400*std::exp(-60*t)); break;
        }
        phase+=tau*freq/rate;
        phase2+=tau*(freq*1.571+3)/rate;
        float body=std::sin(phase), ring=std::sin(phase2);
        for(int c=0;c<2;++c) {
            Noise& a=noise[c];
            float n=a.next(), air=a.mid-a.low, rumble=a.slow*6;
            float s=0;
            switch(family) {
            case 0: {
                float hit=std::exp(-t*60);
                float decay=std::exp(-t*(v==2 ? 1.8f : 4.f));
                s=.7f*body*decay+(rumble+.35f*air)*decay+n*hit*.6f;
                if(v==1 && t>.125f) s+=(1.6f*air+ring)*std::exp(-30*(t-.125f));
                if(v==3 && n>.999f) grains[c]=1;
                s+=grains[c]*n*decay*2;
                grains[c]*=.993f;
                if(v==4) s+=(ring+std::sin(phase*7.27+c*.7))*.32f*std::exp(-3*t);
                s=std::tanh(1.4f*s);
                break;
            }
            case 1: {
                float pan=.72f+(c ? 1 : -1)*.26f*std::tanh(d*8);
                s=pan*env*(rumble*(v==2 ? 3 : .8f)+a.low+env*air*(v==1 ? 2 : .7f));
                if(v==0 || v==4) s+=pan*.31f*body*env*env;
                if(v==1) s+=n*std::exp(-std::abs(d)*80);
                break;
            }
            case 2: {
                float pulse=v==3 ? .55f+.45f*std::sin(20*t+18*t*t) : 1;
                s=pulse*u*u*(rumble+air*u+(v==2 ? n*.6f : .28f*(body+.5f*ring)));
                if(v==4) s+=.25f*u*std::sin(phase*1.008+c);
                break;
            }
            case 3:
                s=(1-u)*(body*.55f+rumble*.65f+air*(1-u));
                if(v==1 || v==3) s+=ring*(1-u)*.5f;
                if(v==4) s=(1-u)*(rumble+air+body*.1f);
                break;
            case 4:
                if(n>(v==3 ? .995f : .9994f)) grains[c]=1;
                grains[c]*=v==3 ? .988f : .973f;
                if(v==0) s=(rumble+.25f*a.low)*(.7f+.25f*std::sin(t*3+c));
                if(v==1) s=.06f*a.mid+grains[c]*n;
                if(v==2) s=rumble*.35f+body*.2f+.16f*std::sin(phase*3.07+c);
                if(v==3) s=.4f*air+grains[c]*a.mid;
                if(v==4) s=(std::sin(t*173+c)>0 ? air : .08f*n)+.24f*grains[c]*body;
                break;
            case 5:
                s=(body+.3f*ring)*std::exp(-t*(v==2 ? 16 : 33))+.5f*n*std::exp(-150*t);
                if(v==1) s=n*(std::exp(-120*t)+.6f*std::exp(-145*std::abs(t-.06f)));
                if(v==3) s=(body+air)*std::sin(phase*.015)*std::exp(-5*t);
                break;
            }
            dc[c]+=.0015f*(s-dc[c]);
            float fade=std::min(1.f,t/(family==4 ? .15f : .001f))*
                       std::min(1.f,float(clip.size()-1-i)/(family==4 ? 7200 : 960));
            clip[i][c]=(s-dc[c])*fade;
            peak=std::max(peak,std::abs(clip[i][c]));
        }
    }
    for(auto& frame:clip) for(float& s:frame) s*=.78f/peak;
    return clip;
}
}
