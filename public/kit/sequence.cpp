#include "MOOS/libMOOS/MOOSLib.h"
#include <sstream>
#include <deque>
#include <cmath>

class Sequence : public CMOOSApp {
    std::deque<int> window;
    int length = 5;
    std::string input = "NUM_VALUE", output = "SEQUENCE_RESULT";
    bool OnStartUp() override {
        m_MissionReader.GetConfigurationParam("Length", length);
        m_MissionReader.GetConfigurationParam("Input", input);
        m_MissionReader.GetConfigurationParam("Output", output);
        return length > 0 && length <= 1000 && Register(input, 0);
    }
    bool OnConnectToServer() override { return Register(input, 0); }
    bool OnNewMail(MOOSMSG_LIST& mail) override {
        for (const auto& msg : mail) {
            if (msg.GetKey() != input || !msg.IsDouble()) continue;
            const double x = msg.GetDouble();
            if (!std::isfinite(x) || std::abs(x) > 1e9) continue;
            window.push_back(static_cast<int>(x));
            if (int(window.size()) < length) continue;
            std::ostringstream out;
            bool odd = true;
            for (int i = 0; i < length; ++i) {
                if (i) out << ":";
                out << window[i];
                if (window[i] % 2 == 0) odd = false;
            }
            out << ",output=" << (odd ? "odd" : "even");
            Notify(output, "values=" + out.str());
            window.pop_front();
        }
        return true;
    }
};
int main(int argc, char** argv) {
    Sequence app;
    if (argc < 2) return 1;
    app.Run(argc > 2 ? argv[2] : "pSequence", argv[1]);
}
