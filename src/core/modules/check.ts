// A small header shared by the newer lesson checks. It is also in the download, so native builds match.
export const helper = String.raw`#pragma once
#include <cmath>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

// Native build: c++ -std=c++17 *.cpp -o lesson && echo submit | ./lesson
// If main.cpp includes your .cpp file, build main.cpp on its own.
namespace masc {
// Results are kept until the end, so your own printing cannot run into them.
struct Notes {
  std::vector<std::string> lines;
  ~Notes() {
    std::cout << '\n';
    for (const auto& line : lines) std::cout << line << '\n';
  }
};
inline Notes notes;
inline std::string tidy(std::string s) {
  for (char& c : s) if (c == '|' || c == '\n') c = c == '|' ? '/' : ' ';
  while (!s.empty() && s.back() == ' ') s.pop_back();
  return s;
}
inline void check(const std::string& name, bool ok, const std::string& got, const std::string& advice) {
  notes.lines.push_back("@check|" + name + '|' + (ok ? '1' : '0') + '|' + tidy(got) + '|' + advice);
}
template <class T> std::string text(const T& v) {
  std::ostringstream s;
  s << std::boolalpha << v;
  return s.str();
}
inline bool nearly(double a, double b, double by = 0.01) { return std::fabs(a - b) <= by; }
inline void expect(const std::string& name, double got, double want, const std::string& unit, const std::string& advice) {
  check(name, nearly(got, want), text(got) + unit + ", expected " + text(want) + unit, advice);
}
inline void row(double x, double a, double b) {
  notes.lines.push_back("@row|" + text(x) + '|' + text(a) + '|' + text(b));
}
inline void say(const std::string& s) { notes.lines.push_back("@say|" + tidy(s)); }
inline bool submitting() {
  std::string mode;
  std::cin >> mode;
  return mode == "submit";
}
// Runs your code with typed input and returns what it printed.
template <class F> std::string printed(F run, const std::string& typed = "") {
  std::istringstream in(typed);
  std::ostringstream out;
  auto* keys = std::cin.rdbuf(in.rdbuf());
  auto* screen = std::cout.rdbuf(out.rdbuf());
  run();
  std::cin.rdbuf(keys);
  std::cin.clear();
  std::cout.rdbuf(screen);
  return out.str();
}
inline bool has(const std::string& s, const std::string& part) { return s.find(part) != std::string::npos; }
}  // namespace masc
`
