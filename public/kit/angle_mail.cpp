#include "MOOS/libMOOS/MOOSLib.h"
#include "angle.hpp"
#include <map>
class Angle : public CMOOSApp {
    std::map<std::string,double> v, at;
    double c=1480, g=.016, bottom=6000, period=1, last=0;
    bool OnStartUp() override {
        m_MissionReader.GetConfigurationParam("SurfaceSpeed",c);
        m_MissionReader.GetConfigurationParam("Gradient",g);
        m_MissionReader.GetConfigurationParam("WaterDepth",bottom);
        m_MissionReader.GetConfigurationParam("Interval",period);
        return period>0;
    }
    bool OnConnectToServer() override {
        for(auto k:{"NAV_X","NAV_Y","NAV_DEPTH","COL_X","COL_Y","COL_DEPTH"}) Register(k,0);
        return true;
    }
    bool OnNewMail(MOOSMSG_LIST& mail) override {
        for(const auto& msg:mail) if(msg.IsDouble()){
            v[msg.GetKey()] = msg.GetDouble();
            at[msg.GetKey()] = msg.GetTime();
        }
        return true;
    }
    bool Iterate() override {
        double now=MOOSTime();
        if(now-last<period) return true;
        last=now;
        double a=NAN;
        bool fresh=true;
        for(auto k:{"NAV_X","NAV_Y","NAV_DEPTH","COL_X","COL_Y","COL_DEPTH"})
            if(!at.count(k)||now-at[k]>20) fresh=false;
        if(fresh) a=elevation(std::hypot(v["NAV_X"]-v["COL_X"],v["NAV_Y"]-v["COL_Y"]),
                              v["NAV_DEPTH"],v["COL_DEPTH"],c,g,bottom);
        Notify("ELEV_ANGLE",a);
        Notify("LAB05_ANSWER","elev_angle="+std::to_string(a)+",id=local");
        return true;
    }
};
int main(int argc,char** argv) {
    if(argc<2) return 1;
    Angle app;
    app.Run(argc>2?argv[2]:"pCommunicationAngle",argv[1]);
}
