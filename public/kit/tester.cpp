#include "MOOS/libMOOS/MOOSLib.h"
#include <charconv>
#include <string_view>

// A separate parser keeps the test independent of pSequence's implementation.
std::string verify(std::string_view record) {
    constexpr std::string_view prefix = "values=", split = ",output=";
    const auto pos = record.find(split);
    if (record.substr(0, prefix.size()) != prefix || pos == record.npos || pos <= prefix.size())
        return "malformed";
    auto fields = record.substr(prefix.size(), pos - prefix.size());
    const auto result = record.substr(pos + split.size());
    if (result != "odd" && result != "even") return "malformed";
    bool even = false;
    for (;;) {
        const auto colon = fields.find(':');
        auto item = fields.substr(0, colon);
        if (item.empty()) return "malformed";
        int value{};
        auto parsed = std::from_chars(item.data(), item.data() + item.size(), value);
        if (parsed.ec != std::errc{} || parsed.ptr != item.data() + item.size()) return "malformed";
        if (value % 2 == 0) even = true;
        if (colon == fields.npos) break;
        fields.remove_prefix(colon + 1);
    }
    return (even == (result == "even")) ? "correct" : "incorrect";
}

class Tester : public CMOOSApp {
    std::string input = "SEQUENCE_RESULT", output = "SEQUENCE_CHECK";
    bool OnStartUp() override {
        m_MissionReader.GetConfigurationParam("Input", input);
        m_MissionReader.GetConfigurationParam("Output", output);
        return !input.empty() && !output.empty() && input != output && Register(input, 0);
    }
    bool OnConnectToServer() override { return Register(input, 0); }
    bool OnNewMail(MOOSMSG_LIST& mail) override {
        for (const auto& message : mail) {
            if (message.GetKey() != input) continue;
            Notify(output, message.IsString() ? verify(message.GetString()) : "malformed");
        }
        return true;
    }
};

int main(int argc, char** argv) {
    if (argc < 2) return 1;
    if (std::string(argv[1]) == "--self-test") {
        return !(verify("values=1:3:-7,output=odd") == "correct" &&
                 verify("values=1:0:3,output=odd") == "incorrect" &&
                 verify("values=2::4,output=even") == "malformed" &&
                 verify("values=2:3m,output=even") == "malformed");
    }
    Tester tester;
    tester.Run(argc > 2 ? argv[2] : "pSequenceTester", argv[1]);
}
