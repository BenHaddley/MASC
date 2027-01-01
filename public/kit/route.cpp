#include <iostream>
#include <string>

class Vehicle {
public:
    virtual double speed() const { return 2.0; }
    virtual ~Vehicle() = default;
};
class Surveyor : public Vehicle {
public:
    double speed() const override { return 1.5; }
};
double seconds(double metres, const Vehicle& boat) {
    return metres / boat.speed();
}
int main(int argc, char** argv) {
    Surveyor boat;
    if (argc < 2) {
        std::cerr << "Supply leg lengths in metres\n";
        return 1;
    }
    double total = 0;
    for (int i = 1; i < argc; ++i) {
        try {
            std::size_t end;
            const std::string arg = argv[i];
            double leg = std::stod(arg, &end);
            if (end != arg.size() || !(leg > 0 && leg <= 10000)) return 2;
            total += seconds(leg, boat);
        } catch (const std::exception&) { return 2; }
    }
    std::cout << total << " s\n";
}
