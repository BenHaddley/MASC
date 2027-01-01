// Module 6, MOOS-IvP middleware. Lessons 73 to 86.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
/** A teaching version of the MOOS calls these lessons use, on simulated time. It is not MOOS. */
const moosHeader = cc`#pragma once
// A small teaching version of MOOS, written for this course. It is not MOOS.
// Names and call shapes follow the real library, so your code keeps its shape when you move it.
// What is different here:
//   Everything is one program on simulated time, so every run gives the same result.
//   There is no network. A host and port only choose between databases the lesson has made.
//   Mail is never lost or late unless the lesson makes it so.
// On a real install, include "MOOS/libMOOS/MOOSLib.h" in place of this file and run MOOSDB yourself.
// Anything inside "namespace teaching" belongs to this course and does not exist in MOOS.
#include <algorithm>
#include <cctype>
#include <cstdlib>
#include <functional>
#include <iostream>
#include <list>
#include <map>
#include <sstream>
#include <string>
#include <utility>
#include <vector>

namespace teaching {
inline double now = 0;  // simulated time in seconds
inline std::string trim(const std::string& s) {
  size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n");
  return a == std::string::npos ? "" : s.substr(a, b - a + 1);
}
inline std::string lower(std::string s) {
  for (char& c : s) c = (char)std::tolower((unsigned char)c);
  return s;
}
}  // namespace teaching

// Seconds since the lesson started. Real MOOS counts from 1970.
inline double MOOSTime() { return teaching::now; }
inline bool MOOSIsNumeric(const std::string& s) {
  return teaching::trim(s).find_first_not_of("1234567890.eE-+") == std::string::npos;
}

// One message: a variable name, a value, when it was published and by whom.
class CMOOSMsg {
 public:
  bool IsDouble() const { return m_cDataType == 'D'; }
  bool IsString() const { return m_cDataType == 'S'; }
  double GetTime() const { return m_dfTime; }
  double GetDouble() const { return m_dfVal; }
  const std::string& GetString() const { return m_sVal; }
  const std::string& GetKey() const { return m_sKey; }
  const std::string& GetSource() const { return m_sSrc; }
  const std::string& GetCommunity() const { return m_sOriginatingCommunity; }
  char m_cDataType = 'D';
  double m_dfVal = 0, m_dfTime = 0;
  std::string m_sKey, m_sVal, m_sSrc, m_sOriginatingCommunity;
  double arrives = 0;  // teaching version only
};
typedef std::list<CMOOSMsg> MOOSMSG_LIST;

namespace teaching {
inline CMOOSMsg msg(const std::string& key, double value, double time, const std::string& source) {
  CMOOSMsg m;
  m.m_sKey = key;
  m.m_dfVal = value;
  m.m_dfTime = time;
  m.m_sSrc = source;
  return m;
}
inline CMOOSMsg words(const std::string& key, const std::string& value, double time, const std::string& source) {
  CMOOSMsg m = msg(key, 0, time, source);
  m.m_cDataType = 'S';
  m.m_sVal = value;
  return m;
}
// Stands in for the MOOSDB program.
class Database {
 public:
  Database(const std::string& h, int p, const std::string& c) : host(h), community(c), port(p) {
    all().push_back(this);
    tell();
  }
  ~Database() { all().erase(std::remove(all().begin(), all().end(), this), all().end()); }
  Database(const Database&) = delete;
  static std::vector<Database*>& all() {
    static std::vector<Database*> v;
    return v;
  }
  static bool up(const Database* d) { return std::count(all().begin(), all().end(), d) > 0; }
  bool has(const std::string& name) { return find(name) != nullptr; }
  // Two clients may not share a name.
  bool join(const std::string& name) {
    if (has(name)) return false;
    clients.push_back({name, {}, {}});
    tell();
    return true;
  }
  // The database forgets what a client asked for when it leaves.
  void leave(const std::string& name) {
    for (size_t i = 0; i < clients.size(); ++i)
      if (clients[i].name == name) {
        clients.erase(clients.begin() + i);
        tell();
        return;
      }
  }
  // A new subscriber is sent the latest value straight away, if there is one.
  void want(const std::string& name, const std::string& var, double interval) {
    Client* c = find(name);
    if (!c) return;
    c->wants[var] = {interval, -1e18};
    if (latest.count(var)) {
      CMOOSMsg m = latest[var];
      m.arrives = now;
      c->wants[var].last = now;
      c->mail.push_back(m);
    }
  }
  // The first post decides whether a variable holds a number or text. Later posts of the other type are refused.
  void post(CMOOSMsg m) {
    if (latest.count(m.m_sKey) && latest[m.m_sKey].m_cDataType != m.m_cDataType) {
      refused.push_back(m);
      return;
    }
    m.m_sOriginatingCommunity = community;
    m.arrives = now;
    latest[m.m_sKey] = m;
    history.push_back(m);
    for (Client& c : clients) {
      auto w = c.wants.find(m.m_sKey);
      if (w == c.wants.end() || now - w->second.last < w->second.interval - 1e-9) continue;
      w->second.last = now;
      c.mail.push_back(m);
    }
  }
  bool take(const std::string& name, MOOSMSG_LIST& out) {
    out.clear();
    Client* c = find(name);
    if (!c) return false;
    for (auto i = c->mail.begin(); i != c->mail.end();) {
      auto next = std::next(i);
      if (i->arrives <= now + 1e-9) out.splice(out.end(), c->mail, i);
      i = next;
    }
    return !out.empty();
  }
  std::vector<std::string> names() const {
    std::vector<std::string> v;
    for (const Client& c : clients) v.push_back(c.name);
    return v;
  }
  // Every accepted post of one variable, oldest first.
  std::vector<CMOOSMsg> posts(const std::string& var) const {
    std::vector<CMOOSMsg> v;
    for (const CMOOSMsg& m : history)
      if (m.m_sKey == var) v.push_back(m);
    return v;
  }
  std::string host, community;
  int port;
  std::vector<CMOOSMsg> history, refused;
  std::map<std::string, CMOOSMsg> latest;

 private:
  struct Wish {
    double interval, last;
  };
  struct Client {
    std::string name;
    std::map<std::string, Wish> wants;
    MOOSMSG_LIST mail;
  };
  Client* find(const std::string& name) {
    for (Client& c : clients)
      if (c.name == name) return &c;
    return nullptr;
  }
  // Real MOOSDB also publishes DB_CLIENTS, a list of names separated by commas.
  void tell() {
    std::string list;
    for (const Client& c : clients) list += c.name + ",";
    post(words("DB_CLIENTS", list, now, "MOOSDB_" + community));
  }
  std::vector<Client> clients;
};
}  // namespace teaching

// A connection from one program to one database.
class CMOOSCommClient {
 public:
  ~CMOOSCommClient() { Close(); }
  // Starts trying to connect. Ask IsConnected whether it worked.
  bool Run(const std::string& sServer, int Port, const std::string& sMyName, unsigned int = 5) {
    Close();
    name = sMyName;
    for (teaching::Database* d : teaching::Database::all())
      if (d->host == sServer && d->port == Port) {
        if (d->join(name)) db = d;
        break;
      }
    return true;
  }
  bool IsConnected() const { return teaching::Database::up(db); }
  bool Close(bool = true) {
    if (IsConnected()) db->leave(name);
    db = nullptr;
    return true;
  }
  // Publishes a value. true means it was sent.
  bool Notify(const std::string& sVar, double dfVal, double dfTime = -1) {
    return send(teaching::msg(sVar, dfVal, dfTime < 0 ? MOOSTime() : dfTime, name));
  }
  bool Notify(const std::string& sVar, int nVal, double dfTime = -1) { return Notify(sVar, (double)nVal, dfTime); }
  bool Notify(const std::string& sVar, const std::string& sVal, double dfTime = -1) {
    return send(teaching::words(sVar, sVal, dfTime < 0 ? MOOSTime() : dfTime, name));
  }
  bool Notify(const std::string& sVar, const char* sVal, double dfTime = -1) { return Notify(sVar, std::string(sVal), dfTime); }
  // Asks for a variable. dfInterval is the shortest time between messages, and 0 means every one.
  bool Register(const std::string& sVar, double dfInterval = 0) {
    if (!IsConnected()) return false;
    db->want(name, sVar, dfInterval);
    return true;
  }
  // Empties the mailbox into your list. false means there was no mail.
  bool Fetch(MOOSMSG_LIST& MsgList) {
    MsgList.clear();
    return IsConnected() && db->take(name, MsgList);
  }
  std::string GetMOOSName() const { return name; }
  std::string GetCommunityName() const { return IsConnected() ? db->community : ""; }

 private:
  bool send(const CMOOSMsg& m) {
    if (!IsConnected()) return false;
    db->post(m);
    return true;
  }
  teaching::Database* db = nullptr;
  std::string name;
};

// Reads the text of a .moos mission file. The real one opens a file on disk.
class CMOOSFileReader {
 public:
  typedef std::vector<std::pair<std::string, std::string>> Settings;
  bool SetFile(const std::string& text) {
    top.clear();
    blocks.clear();
    Settings* into = &top;
    std::istringstream lines(text);
    for (std::string line; std::getline(lines, line);) {
      line = teaching::trim(line.substr(0, line.find("//")));
      size_t at = line.find('=');
      if (!line.empty() && line[0] == '}') into = &top;
      if (at == std::string::npos) continue;
      std::string key = teaching::lower(teaching::trim(line.substr(0, at))), value = teaching::trim(line.substr(at + 1));
      if (key == "processconfig") into = &blocks[teaching::lower(value)];
      else if (!value.empty()) into->push_back({key, value});
    }
    return true;
  }
  // These leave your variable alone and return false if the setting is not there.
  bool GetValue(const std::string& sName, std::string& sResult) { return look(top, sName, sResult); }
  bool GetValue(const std::string& sName, double& dfResult) {
    std::string s;
    if (!GetValue(sName, s) || !MOOSIsNumeric(s)) return false;
    dfResult = std::atof(s.c_str());
    return true;
  }
  bool GetValue(const std::string& sName, int& nResult) {
    double d = 0;
    if (!GetValue(sName, d)) return false;
    nResult = (int)d;
    return true;
  }
  // Every value of one setting in one block. Teaching version only.
  std::vector<std::string> every(const std::string& block, const std::string& name) {
    std::vector<std::string> v;
    for (auto& s : blocks[teaching::lower(block)])
      if (s.first == teaching::lower(name)) v.push_back(s.second);
    return v;
  }

 protected:
  static bool look(const Settings& list, const std::string& name, std::string& out) {
    for (auto& s : list)
      if (s.first == teaching::lower(name)) {
        out = s.second;
        return true;
      }
    return false;
  }
  Settings top;
  std::map<std::string, Settings> blocks;
};
// Reads the ProcessConfig block that belongs to one program.
class CProcessConfigReader : public CMOOSFileReader {
 public:
  void SetAppName(const std::string& sAppName) { app = teaching::lower(sAppName); }
  bool GetConfigurationParam(const std::string& sParam, std::string& sVal) { return look(blocks[app], sParam, sVal); }
  // As in the real one, text that starts with a digit is accepted, and reading stops at the first odd character.
  bool GetConfigurationParam(const std::string& sParam, double& dfVal) {
    std::string s;
    if (!GetConfigurationParam(sParam, s) || !(std::isdigit((unsigned char)s[0]) || s[0] == '-')) return false;
    dfVal = std::atof(s.c_str());
    return true;
  }
  bool GetConfigurationParam(const std::string& sParam, int& nVal) {
    std::string s;
    if (!GetConfigurationParam(sParam, s)) return false;
    nVal = std::atoi(s.c_str());
    return true;
  }

 private:
  std::string app;
};

namespace teaching {
class Community;
}
// The base of every MOOS application. You replace the functions you need.
class CMOOSApp {
 public:
  virtual ~CMOOSApp() {}
  bool Notify(const std::string& sVar, double dfVal, double dfTime = -1) { return m_Comms.Notify(sVar, dfVal, dfTime); }
  bool Notify(const std::string& sVar, int nVal, double dfTime = -1) { return m_Comms.Notify(sVar, nVal, dfTime); }
  bool Notify(const std::string& sVar, const std::string& sVal, double dfTime = -1) { return m_Comms.Notify(sVar, sVal, dfTime); }
  bool Notify(const std::string& sVar, const char* sVal, double dfTime = -1) { return m_Comms.Notify(sVar, sVal, dfTime); }
  bool Register(const std::string& sVar, double dfInterval = 0) { return m_Comms.Register(sVar, dfInterval); }
  double GetAppFreq() { return m_dfFreq; }  // ticks per second, from AppTick
  std::string GetAppName() { return m_Comms.GetMOOSName(); }

 protected:
  virtual bool OnStartUp() { return true; }               // once, after the first connection. false stops the program
  virtual bool OnConnectToServer() { return true; }       // every time a connection is made
  virtual bool OnNewMail(MOOSMSG_LIST&) { return true; }  // each tick, only if there is mail
  virtual bool Iterate() { return true; }                 // each tick, after the mail
  CMOOSCommClient m_Comms;
  CProcessConfigReader m_MissionReader;
  double m_dfFreq = 5;
  friend class teaching::Community;
};

namespace teaching {
// Uses up simulated time, like a slow calculation.
inline void spend(double seconds) { now += seconds; }

// One Run line from the ANTLER block of a mission file.
struct Launch {
  std::string program, name;
};
inline std::vector<Launch> antler(const std::string& mission) {
  CMOOSFileReader file;
  file.SetFile(mission);
  std::vector<Launch> list;
  for (const std::string& s : file.every("ANTLER", "Run")) {
    std::string program = trim(s.substr(0, s.find_first_of("@~")));
    size_t alias = s.find('~');
    list.push_back({program, alias == std::string::npos ? program : trim(s.substr(alias + 1))});
  }
  return list;
}

// One database and its applications, all run on simulated time.
class Community {
 public:
  explicit Community(const std::string& text = "") : mission(text), db(word("ServerHost", "localhost"), (int)number("ServerPort", 9000), word("Community", "nautilus")) {}
  // Connects an application and starts it. false means it is not running.
  bool launch(CMOOSApp& app, const std::string& name) {
    app.m_MissionReader.SetFile(mission);
    app.m_MissionReader.SetAppName(name);
    app.m_MissionReader.GetConfigurationParam("AppTick", app.m_dfFreq);
    app.m_Comms.Run(db.host, db.port, name);
    if (!app.m_Comms.IsConnected()) return false;
    app.OnConnectToServer();
    if (!app.OnStartUp()) {
      app.m_Comms.Close();
      return false;
    }
    slots.push_back({&app, name, now, 1});
    return true;
  }
  // Breaks a connection. The application keeps running, but gets no mail.
  void cut(CMOOSApp& app) { app.m_Comms.Close(); }
  void restore(CMOOSApp& app) {
    for (Slot& s : slots)
      if (s.app == &app) {
        app.m_Comms.Run(db.host, db.port, s.name);
        app.OnConnectToServer();
      }
  }
  // Does something at a set time.
  void at(double time, std::function<void()> work) { events.push_back({time, std::move(work)}); }
  // Runs every event and every tick up to and including this time.
  void run(double until) {
    for (;;) {
      size_t e = events.size(), a = slots.size();
      for (size_t i = 0; i < events.size(); ++i)
        if (e == events.size() || events[i].time < events[e].time - 1e-9) e = i;
      for (size_t i = 0; i < slots.size(); ++i)
        if (a == slots.size() || slots[i].due() < slots[a].due() - 1e-9) a = i;
      double te = e < events.size() ? events[e].time : 1e18, ta = a < slots.size() ? slots[a].due() : 1e18;
      if (std::min(te, ta) > until + 1e-9) break;
      if (te <= ta + 1e-9) {
        now = te;
        auto work = std::move(events[e].work);
        events.erase(events.begin() + e);
        work();
      } else {
        now = ta;
        CMOOSApp& app = *slots[a].app;
        MOOSMSG_LIST mail;
        if (app.m_Comms.Fetch(mail)) {
          mail.sort([](const CMOOSMsg& x, const CMOOSMsg& y) { return x.m_dfTime < y.m_dfTime; });
          app.OnNewMail(mail);
        }
        if (app.m_Comms.IsConnected()) app.Iterate();
        Slot& s = slots[a];
        ++s.ticks;
        // A tick that ran too long makes the next one late.
        if (s.due() < now) s.start += now - s.due();
      }
    }
    now = until;
  }

 private:
  struct Slot {
    CMOOSApp* app;
    std::string name;
    double start;
    long ticks;
    double due() const { return start + ticks / app->GetAppFreq(); }
  };
  struct Event {
    double time;
    std::function<void()> work;
  };
  std::string word(const std::string& name, std::string other) {
    now = 0;
    CMOOSFileReader f;
    f.SetFile(mission);
    f.GetValue(name, other);
    return other;
  }
  double number(const std::string& name, double other) {
    CMOOSFileReader f;
    f.SetFile(mission);
    f.GetValue(name, other);
    return other;
  }
  std::string mission;

 public:
  Database db;

 private:
  std::vector<Slot> slots;
  std::vector<Event> events;
};
}  // namespace teaching
`
const extra = { 'moos_teaching.h': moosHeader }
export const moos: CoreLesson[] = [
  {
    id: 'l3',
    will: 'You’ll get a depth from the sensor program to the helm program and draw the path it took.',
    matters: 'This matters because Nautilus runs as several programs, and a message with the wrong name reaches nobody.',
    minutes: '10–15',
    needs: ['f2', 'masc-035'],
    success: 'The helm receives every depth, and your drawing names the sender, the variable and the reader.',
    watch: 'Which software lets the programs share information, and which program makes decisions for the vehicle?',
    after: 'MOOS lets programs publish and subscribe. The helm is one of those programs. The captions may spell MOOS as “Moose”. Draw a path from the depth sensor through the shared database, MOOSDB, to the helm.',
    explain: [
      'So far your code has been one program. A real vehicle runs many, so a fault in the camera cannot stop the steering. Each running program is called a process.',
      'MOOS is a set of tools that lets them share data. In the middle is a database called MOOSDB. A program publishes a value under a name with `Notify`, and asks for a name with `Register`. Whenever that name is published, MOOSDB sends a copy to everyone who asked.',
      'The two programs never meet. iDepth does not know pHelm exists, so either can be replaced or restarted alone.',
      'The names must match exactly. If iDepth publishes NAV_DEPTH = 12.5 and pHelm asks for DEPTH, both are connected and nothing arrives. Nobody reports an error.',
      'It is a little like tuning a receiver to a channel. The difference is that MOOSDB also remembers the last value.',
      'A browser cannot run MOOS. This page uses a small teaching version in `moos_teaching.h`, where the database and programs are objects in one program. Real MOOS runs each as its own process and sends messages over a network connection.',
    ],
    predict: {
      ask: 'iDepth publishes NAV_DEPTH. pHelm is connected and registered for DEPTH. What does pHelm get?',
      choices: [
        { text: 'The depth, because the meaning is the same', why: 'MOOSDB compares names letter by letter. It does not know what they mean.' },
        { text: 'An error about the name', why: 'A program may ask for a name before anyone publishes it, so this is not an error.' },
        { text: 'Nothing', right: true, why: 'Yes. Both connections are fine, and the message has no reader.' },
      ],
    },
    steps: [
      'Press Run. iDepth sends 12.5 m. See whether pHelm receives it.',
      'Change the name that pHelm registers for. Run again.',
      'Now the path is printed, with a question mark for the sender. Ask the message who sent it with `msg.GetSource()`.',
      'Submit. Other depths and another message are sent, and your path has to follow them.',
    ],
    hints: [
      'Compare the name inside `Notify` with the name inside `Register`.',
      'A message can answer `GetKey()` for its variable name and `GetSource()` for its sender.',
      '`comms.Register("NAV_DEPTH");` and `return msg.GetSource() + " > " + msg.GetKey() + " > " + reader;`',
    ],
    cause: { text: 'If nothing arrives, the two names still differ. For calling methods on an object, go back to', lesson: 'masc-035' },
    gained: 'Nautilus’s sensor and helm are now separate programs that share a depth.',
    task: {
      kind: 'code',
      file: 'path.cpp',
      extra,
      starter: cc`// Two separate programs share one database. Neither knows about the other.

// Runs inside iDepth, the pressure sensor program. depth is in metres.
void sensor(CMOOSCommClient& comms, double depth) {
  comms.Notify("NAV_DEPTH", depth);
}

// Runs once inside pHelm, when it starts.
void helmStart(CMOOSCommClient& comms) {
  comms.Register("DEPTH");
}

// Draws the path of a message that arrived, as sender > variable > reader.
std::string path(CMOOSMsg msg, std::string reader) {
  return "? > " + msg.GetKey() + " > " + reader;
}
`,
      solution: cc`// Two separate programs share one database. Neither knows about the other.

// Runs inside iDepth, the pressure sensor program. depth is in metres.
void sensor(CMOOSCommClient& comms, double depth) {
  comms.Notify("NAV_DEPTH", depth);
}

// Runs once inside pHelm, when it starts.
void helmStart(CMOOSCommClient& comms) {
  comms.Register("NAV_DEPTH");
}

// Draws the path of a message that arrived, as sender > variable > reader.
std::string path(CMOOSMsg msg, std::string reader) {
  return msg.GetSource() + " > " + msg.GetKey() + " > " + reader;
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "path.cpp"

static std::string squash(std::string s) {
  s.erase(std::remove(s.begin(), s.end(), ' '), s.end());
  return s;
}
int main() {
  using namespace masc;
  teaching::Database db("localhost", 9000, "nautilus");
  CMOOSCommClient iDepth, pHelm, pLogger;
  iDepth.Run("localhost", 9000, "iDepth");
  pHelm.Run("localhost", 9000, "pHelm");
  pLogger.Run("localhost", 9000, "pLogger");
  helmStart(pHelm);
  pLogger.Register("NAV_DEPTH");
  auto send = [&](double depth) {
    MOOSMSG_LIST mail;
    pHelm.Fetch(mail);
    sensor(iDepth, depth);
    pHelm.Fetch(mail);
    return mail;
  };
  MOOSMSG_LIST mail = send(12.5);
  std::cout << "Teaching version of MOOS, not the real one.\niDepth publishes a depth of 12.5 m.\n";
  for (const CMOOSMsg& m : mail) std::cout << "Path: " << path(m, "pHelm") << ", value " << m.GetDouble() << '\n';
  if (mail.empty()) std::cout << "pHelm received nothing. It is connected, but nobody publishes the name it asked for.\n";
  if (!submitting()) return 0;
  auto arrived = [&](const std::string& name, double depth) {
    MOOSMSG_LIST m = send(depth);
    bool ok = !m.empty() && nearly(m.back().GetDouble(), depth);
    check(name, ok, m.empty() ? "nothing arrived" : text(m.back().GetDouble()) + " m arrived, expected " + text(depth) + " m", "pHelm has to register for the same name that iDepth publishes.");
  };
  arrived("The depth reaches the helm", 31.25);
  arrived("A reading above the surface arrives too", -0.2);
  MOOSMSG_LIST heard;
  pLogger.Fetch(heard);
  check("Other programs still find NAV_DEPTH", heard.size() == 3, text(heard.size()) + " of 3 messages", "Leave the name that iDepth publishes as it was. Change what pHelm asks for.");
  auto drawn = [](const std::string& name, const CMOOSMsg& m, const std::string& reader) {
    std::string want = m.GetSource() + " > " + m.GetKey() + " > " + reader, got = path(m, reader);
    check(name, squash(got) == squash(want), got + ", expected " + want, "Use GetSource for the sender, then GetKey, then reader.");
  };
  drawn("The path names all three parts", teaching::msg("NAV_DEPTH", 12.5, 0, "iDepth"), "pHelm");
  drawn("Another message draws its own path", teaching::msg("NAV_HEADING", 271, 4, "iCompass"), "pLogger");
}
`,
    },
  },
  {
    id: 'b1',
    will: 'You’ll connect a client to Nautilus’s database and prove it is the right one.',
    matters: 'This matters because two vehicles can run on one computer, and connecting to the wrong one still looks like success.',
    minutes: '10–15',
    needs: ['l3', 'masc-033'],
    success: 'The client uses the port in the mission file and says yes only when the community name matches.',
    watch: 'After the mission starts, what name does the ship have, and what else is listed beside it?',
    after: 'The video starts a whole example mission called Alpha. You’ll do the first part, which is one database and one client.',
    explain: [
      'A program finds its database with two settings. The host is the computer, and localhost means this one. The port is a number that picks one service on that computer. MOOSDB uses 9000 unless you say otherwise.',
      'The community is the name of the whole group, usually the vehicle. All three sit at the top of a mission file, a text file ending in .moos.',
      'Say the survey boat’s database is on port 9000 and Nautilus’s is on 9001. A client with 9000 written in its code connects happily and reads the boat’s depth. So a connection proves something is listening. The community name proves who it is.',
      '`mission.GetValue("ServerPort", port)` looks up a setting and puts it in your variable. If the setting is missing, your variable keeps the value it had.',
      'This page is a teaching version with no network. On a real install you would type `MOOSDB nautilus.moos` in one terminal, and `uXMS nautilus.moos --all` in another to connect a client and look around.',
    ],
    predict: {
      ask: 'Your client connects to localhost on port 9000, and IsConnected is true. What do you know?',
      choices: [
        { text: 'You are connected to Nautilus', why: 'Any vehicle’s database could be using that port. Check its community name.' },
        { text: 'A database is listening there', right: true, why: 'Yes. That is all a connection proves.' },
        { text: 'The sensors are running', why: 'The database can run with no other programs at all.' },
      ],
    },
    steps: [
      'Press Run. The mission file asks for Nautilus. Read which community the client joined.',
      'Read ServerPort from the mission into port, before the call to `Run`.',
      'Read Community too. Return true only if the client is connected and `comms.GetCommunityName()` is the same.',
      'Submit. It is tested with other ports, a port with no database, and a file with the wrong name in it.',
    ],
    hints: [
      'The line for ServerHost shows the pattern. ServerPort works the same way.',
      'Make `std::string community;` and fill it from the mission. Compare it after you connect.',
      '`return comms.IsConnected() && comms.GetCommunityName() == community;`',
    ],
    cause: { text: 'If it always joins the boat, port is never read from the file. For how a function can fill in your variable, go back to', lesson: 'masc-033' },
    gained: 'Nautilus’s programs can now find their own database and refuse the wrong one.',
    task: {
      kind: 'code',
      file: 'connect.cpp',
      extra,
      starter: cc`// mission reads the settings at the top of a .moos file.
// Connects comms to the database the file names. Returns true only if it is the right community.
bool connectTo(CMOOSCommClient& comms, CMOOSFileReader& mission) {
  std::string host = "localhost";
  int port = 9000;
  mission.GetValue("ServerHost", host);
  comms.Run(host, port, "uCheck");
  return comms.IsConnected();
}
`,
      solution: cc`// mission reads the settings at the top of a .moos file.
// Connects comms to the database the file names. Returns true only if it is the right community.
bool connectTo(CMOOSCommClient& comms, CMOOSFileReader& mission) {
  std::string host = "localhost";
  int port = 9000;
  std::string community;
  mission.GetValue("ServerHost", host);
  mission.GetValue("ServerPort", port);
  mission.GetValue("Community", community);
  comms.Run(host, port, "uCheck");
  return comms.IsConnected() && comms.GetCommunityName() == community;
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "connect.cpp"

struct Answer { bool yes; std::string joined; };
static Answer student(const std::string& text) {
  CMOOSCommClient comms;
  CMOOSFileReader mission;
  mission.SetFile(text);
  bool yes = connectTo(comms, mission);
  return {yes, comms.IsConnected() ? comms.GetCommunityName() : "nothing"};
}
static std::string tell(const Answer& a) { return "joined " + a.joined + " and returned " + masc::text(a.yes); }
int main() {
  using namespace masc;
  teaching::Database boat("localhost", 9000, "boat"), nautilus("localhost", 9001, "nautilus"), glider("localhost", 9123, "glider");
  const std::string file = "ServerHost = localhost\nServerPort = 9001\nCommunity  = nautilus\n";
  std::cout << "Teaching version of MOOS, not the real one.\nTwo databases are running: boat on port 9000 and nautilus on port 9001.\n\n" << file << "\nYour client " << tell(student(file)) << '\n';
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::string& text, bool want, const std::string& joined, const std::string& advice) {
    Answer a = student(text);
    check(name, a.yes == want && (joined.empty() || a.joined == joined), tell(a), advice);
  };
  test("Joins Nautilus on port 9001", file, true, "nautilus", "Read ServerPort from the mission before you connect.");
  test("Joins a vehicle on another port", "ServerHost = localhost\nServerPort = 9123\nCommunity = glider\n", true, "glider", "Use the port in the file, not a fixed number.");
  test("A file with no port uses 9000", "ServerHost = localhost\nCommunity = boat\n", true, "boat", "Start port at 9000, so it keeps that value when the setting is missing.");
  test("A port with no database gives false", "ServerHost = localhost\nServerPort = 9500\nCommunity = nautilus\n", false, "nothing", "Check IsConnected.");
  test("The wrong community gives false", "ServerHost = localhost\nServerPort = 9000\nCommunity = nautilus\n", false, "", "It connected to the boat. Compare GetCommunityName with the Community in the file.");
}
`,
    },
  },
  {
    id: 'b2',
    will: 'You’ll read two screens from a scope and find which value changed and who changed it.',
    matters: 'This matters because a number that moves tells you little until you know which program is writing it.',
    minutes: '10–15',
    needs: ['l3', 'masc-030'],
    success: 'You name the variable whose value changed and its latest writer, and you are not fooled by one that was posted again unchanged.',
    watch: 'What does topic info count, and which count changes once echo is running?',
    after: 'The video inspects a ROS 2 topic. MOOS has a scope called uXMS, which shows each variable’s last value with its source and time.',
    explain: [
      'A scope is a client that only looks. It shows one row for each variable, with its value, its source and the time it was posted. The source is the name of the program that wrote it last.',
      'A new time does not mean a new value. A stopped vehicle posts NAV_SPEED = 0 again and again, and the time moves on while the value stays. If you want to know what changed, compare values.',
      'Look at the source on the newer screen. Two programs are allowed to write the same variable, and MOOSDB keeps whichever post came last. Say NAV_HEADING was 90 from iCompass and is now 180 from uPokeDB. The older screen would blame the compass for a number someone typed in.',
      'The screens here are lists from a teaching version, not from real MOOS. On a real install, `uXMS nautilus.moos NAV_DEPTH NAV_SPEED -st` shows two variables with their source and time. uMS is the older graphical tool for the same job.',
    ],
    predict: {
      ask: 'Between two screens, NAV_SPEED goes from 0 at 4.0 s to 0 at 4.5 s. What happened?',
      choices: [
        { text: 'It was posted again with the same value', right: true, why: 'Yes. The publisher is alive and the vehicle is still stopped.' },
        { text: 'The speed changed', why: 'The time changed. Both values are 0.' },
        { text: 'The publisher has stopped', why: 'A stopped publisher would leave the time at 4.0 s.' },
      ],
    },
    steps: [
      'Press Run. Compare the two screens yourself, then read what the starter picked.',
      'Change the test so it compares values instead of times.',
      'Take the source from the newer screen.',
      'Submit. In one test a second program takes over a variable.',
    ],
    hints: [
      'The loop is fine. Look at what the if compares.',
      '`GetDouble()` gives the value of a message, and != means not equal.',
      '`if (after[i].GetDouble() != before[i].GetDouble()) {` and `source = after[i].GetSource();`',
    ],
    cause: { text: 'If it picks a value that did not change, the if still uses the time. For finding the first match, go back to', lesson: 'masc-030' },
    gained: 'You can now trace any changing number on Nautilus to the program behind it.',
    task: {
      kind: 'code',
      file: 'scope.cpp',
      extra,
      starter: cc`// before and after are two screens from a scope. Each lists the same variables in the same order.
// Set changed to the first variable with a different value, and source to the program that wrote it last.
// If no value changed, leave both empty.
std::string changed = "";
std::string source = "";
for (int i = 0; i < (int)after.size(); i++) {
  if (after[i].GetTime() != before[i].GetTime()) {
    changed = after[i].GetKey();
    source = before[i].GetSource();
    break;
  }
}
`,
      solution: cc`// before and after are two screens from a scope. Each lists the same variables in the same order.
// Set changed to the first variable with a different value, and source to the program that wrote it last.
// If no value changed, leave both empty.
std::string changed = "";
std::string source = "";
for (int i = 0; i < (int)after.size(); i++) {
  if (after[i].GetDouble() != before[i].GetDouble()) {
    changed = after[i].GetKey();
    source = after[i].GetSource();
    break;
  }
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"

typedef std::vector<CMOOSMsg> Screen;
struct Found { std::string changed, source; };
static Found student(const Screen& before, const Screen& after) {
#include "scope.cpp"
  return {changed, source};
}
static std::string tell(const Found& f) { return f.changed.empty() ? "nothing changed" : f.changed + " from " + (f.source.empty() ? "nobody" : f.source); }
static void show(const std::string& title, const Screen& s) {
  std::cout << title << '\n';
  for (const CMOOSMsg& m : s) std::cout << "  " << m.GetKey() << " = " << m.GetDouble() << "   source " << m.GetSource() << ", time " << m.GetTime() << '\n';
}
int main() {
  using namespace masc;
  // Two looks at a teaching database, half a second apart.
  teaching::Database db("localhost", 9000, "nautilus");
  CMOOSCommClient iSpeed, iDepth, iCompass;
  iSpeed.Run("localhost", 9000, "iSpeed");
  iDepth.Run("localhost", 9000, "iDepth");
  iCompass.Run("localhost", 9000, "iCompass");
  auto post = [&](double time, double depth) {
    teaching::now = time;
    iSpeed.Notify("NAV_SPEED", 0.0);
    iDepth.Notify("NAV_DEPTH", depth);
    iCompass.Notify("NAV_HEADING", 90.0);
    return Screen{db.latest["NAV_SPEED"], db.latest["NAV_DEPTH"], db.latest["NAV_HEADING"]};
  };
  Screen a = post(4, 12), b = post(4.5, 12.4);
  std::cout << "Teaching scope, not real uXMS output.\n";
  show("First screen", a);
  show("Second screen", b);
  std::cout << "Your answer: " << tell(student(a, b)) << '\n';
  if (!submitting()) return 0;
  auto m = teaching::msg;
  auto test = [](const std::string& name, const Screen& x, const Screen& y, const std::string& changed, const std::string& source, const std::string& advice) {
    Found f = student(x, y);
    check(name, f.changed == changed && f.source == source, tell(f) + ", expected " + tell({changed, source}), advice);
  };
  test("Finds the moving depth", a, b, "NAV_DEPTH", "iDepth", "NAV_SPEED was posted again with the same value. Compare values, not times.");
  test("Names the program that took over", {m("NAV_HEADING", 90, 1, "iCompass")}, {m("NAV_HEADING", 180, 2, "uPokeDB")}, "NAV_HEADING", "uPokeDB", "Take the source from the newer screen.");
  test("Posted again is not changed", {m("NAV_SPEED", 0, 1, "iSpeed"), m("NAV_X", -40, 1, "iGPS")}, {m("NAV_SPEED", 0, 2, "iSpeed"), m("NAV_X", -40, 2, "iGPS")}, "", "", "Only the times are different here, so both answers stay empty.");
  test("A change through zero counts", {m("NAV_Y", 5, 1, "iGPS"), m("NAV_X", 0, 1, "iGPS")}, {m("NAV_Y", 5, 2, "iGPS"), m("NAV_X", -0.5, 2, "iGPS")}, "NAV_X", "iGPS", "Use != so a fall counts as well as a rise.");
}
`,
    },
  },
  {
    id: 'b3',
    will: 'You’ll publish a test depth by hand and prove that another program received it.',
    matters: 'This matters because a test value that never arrived makes a healthy program look broken.',
    minutes: '15–20',
    needs: ['b2', 'masc-020'],
    success: 'The depth arrives as a number, and your function says true only when it really did.',
    watch: 'The viewer leaves some numbers out of the message. What value do they get?',
    after: 'The ROS 2 command in the video repeats its message until you stop it. The MOOS tool, uPokeDB, sends once. A MOOS variable also holds one number or one piece of text, not a group of numbers.',
    explain: [
      'To test a helm you do not need a real sensor. You can publish a depth yourself and watch what happens. MOOS users call this a poke.',
      'Two things go wrong. The first is the type. A message holds a number or text, and "12.5" in quotes is text. MOOSDB remembers which type a variable was first given, and refuses the other one later. The sender is not told.',
      'The second is believing it worked. `Notify` returning true only means it was sent. To know it arrived, look in the mail of a program that asked for it.',
      '`watcher.Fetch(mail)` empties the waiting messages into a list. To visit each one, write `for (CMOOSMsg& msg : mail)`. Each time round, msg is the next message. Check its name, its value and its source, because the real sensor may have posted the same depth.',
      'This page is a teaching version. On a real install, `uPokeDB nautilus.moos NAV_DEPTH=12.5` does the same and then waits to see the result. Writing `NAV_DEPTH:=12.5` sends text instead.',
    ],
    predict: {
      ask: 'iDepth has been posting NAV_DEPTH as a number. You poke it with the text "12.5". What does the helm see?',
      choices: [
        { text: '12.5', why: 'It looks like a number to you. To MOOSDB it is the wrong type for this variable.' },
        { text: '0', why: 'The text is never stored, so nothing is turned into a zero.' },
        { text: 'The last depth from iDepth', right: true, why: 'Yes. The poke is refused and the old value stays.' },
      ],
    },
    steps: [
      'Press Run. The starter says the poke worked. Compare that with what the database holds.',
      'Publish depth itself, not text.',
      'Start with arrived as false. Fetch the watcher’s mail and set arrived to true if one message has the right name, value and source.',
      'Submit. In one test the watcher never asked for depth, and in another the sensor posts the same number.',
    ],
    hints: [
      '`std::to_string` turns a number into text. Leave it out.',
      'Make `MOOSMSG_LIST mail;`, call `watcher.Fetch(mail);` and loop over mail with the for line above. Join the tests with &&.',
      '`if (msg.GetKey() == "NAV_DEPTH" && msg.GetDouble() == depth && msg.GetSource() == tester.GetMOOSName()) { arrived = true; }`',
    ],
    cause: { text: 'If the depth never changes, it is still being sent as text. For the difference between types, go back to', lesson: 'masc-020' },
    gained: 'You can now feed Nautilus a test value and know whether it got through.',
    task: {
      kind: 'code',
      file: 'poke.cpp',
      extra,
      starter: cc`// Publishes a test depth in metres from tester.
// Returns true only if watcher received it.
bool poke(CMOOSCommClient& tester, CMOOSCommClient& watcher, double depth) {
  tester.Notify("NAV_DEPTH", std::to_string(depth));
  bool arrived = true;
  return arrived;
}
`,
      solution: cc`// Publishes a test depth in metres from tester.
// Returns true only if watcher received it.
bool poke(CMOOSCommClient& tester, CMOOSCommClient& watcher, double depth) {
  tester.Notify("NAV_DEPTH", depth);
  bool arrived = false;
  MOOSMSG_LIST mail;
  watcher.Fetch(mail);
  for (CMOOSMsg& msg : mail) {
    if (msg.GetKey() == "NAV_DEPTH" && msg.GetDouble() == depth && msg.GetSource() == tester.GetMOOSName()) {
      arrived = true;
    }
  }
  return arrived;
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "poke.cpp"

// A fresh database each time. iDepth has already posted 3 m.
struct Bench {
  teaching::Database db{"localhost", 9000, "nautilus"};
  CMOOSCommClient sensor, tester, watcher;
  Bench(bool listening = true, bool connected = true) {
    sensor.Run("localhost", 9000, "iDepth");
    if (connected) tester.Run("localhost", 9000, "uPokeDB");
    watcher.Run("localhost", 9000, "pHelm");
    if (listening) watcher.Register("NAV_DEPTH");
    sensor.Notify("NAV_DEPTH", 3.0);
  }
  double depth() { return db.latest["NAV_DEPTH"].GetDouble(); }
};
int main() {
  using namespace masc;
  {
    Bench b;
    bool said = poke(b.tester, b.watcher, 12.5);
    std::cout << "Teaching version of MOOS, not the real one.\nPoked NAV_DEPTH with 12.5 m.\nYour function returned " << text(said) << ". The database holds " << b.depth() << " m from " << b.db.latest["NAV_DEPTH"].GetSource() << ".\n";
    if (!b.db.refused.empty()) std::cout << "The database refused a post, because NAV_DEPTH holds numbers and this was text.\n";
  }
  if (!submitting()) return 0;
  auto lands = [](const std::string& name, double depth) {
    Bench b;
    bool said = poke(b.tester, b.watcher, depth);
    check(name, said && nearly(b.depth(), depth, 1e-9), "returned " + text(said) + ", database holds " + text(b.depth()) + " m", "Publish depth as a number, and look for it in the watcher's mail.");
  };
  lands("12.5 m is delivered", 12.5);
  lands("The surface is delivered", 0);
  lands("A small negative depth is delivered", -0.3);
  {
    Bench deaf(false);
    check("A watcher that never asked gives false", !poke(deaf.tester, deaf.watcher, 8), "the watcher has no mail", "Do not return true until you have found the message in its mail.");
  }
  {
    Bench cut(true, false);
    cut.sensor.Notify("NAV_DEPTH", 8.0);
    check("The sensor's own 8 m is not your poke", !poke(cut.tester, cut.watcher, 8), "the only 8 m came from iDepth", "The tester was not connected. Check the source of the message as well as its value.");
  }
  Bench busy;
  for (double d : {3.1, 3.2, 3.3}) busy.sensor.Notify("NAV_DEPTH", d);
  check("Your poke is found among other mail", poke(busy.tester, busy.watcher, 20), "five messages were waiting", "Look at every message, and do not set arrived back to false.");
}
`,
    },
  },
  {
    id: 'b4',
    will: 'You’ll start a small community from a mission file and name any program that did not connect.',
    matters: 'This matters because a launcher can start a program that fails a moment later, and the vehicle would dive without it.',
    minutes: '15–20',
    needs: ['b1', 'masc-029'],
    success: 'The mission file starts all four programs, and your check names exactly the ones that are absent.',
    watch: 'Which two things does each node line in the launch file need?',
    after: 'The video writes a ROS 2 launch file in XML. MOOS has a launcher called pAntler, which reads a list from the mission file.',
    explain: [
      'Opening a terminal for every program is slow, and you will forget one. pAntler reads the ANTLER block of the mission file and starts one program for each Run line. MSBetweenLaunches is the wait between them, in milliseconds.',
      'Started is not the same as connected. A name may be misspelt, a program may crash, or it may be looking on the wrong port. MOOSDB publishes a variable called DB_CLIENTS with the name of every connected client, so that is where you check.',
      'Counting is not enough. Suppose you want three programs and see three names, but one of them is uXMS, the scope you opened. One of yours is missing. Compare names.',
      'In the code, the text between `R"(` and `)"` is kept exactly as typed, over several lines. That lets you edit a mission file here.',
      'This page launches pretend programs inside a teaching version. On a real install you would save the text as nautilus.moos and run `pAntler nautilus.moos`, then `uXMS nautilus.moos DB_CLIENTS`.',
    ],
    predict: {
      ask: 'You want iDepth, pDepthFilter and pHelm. DB_CLIENTS shows iDepth, pHelm and uXMS. Is everything running?',
      choices: [
        { text: 'Yes, there are three of each', why: 'The counts match by luck. uXMS is not one of the three you want.' },
        { text: 'No, pDepthFilter is missing', right: true, why: 'Yes. Compare the names, not the number of them.' },
        { text: 'You cannot tell from this', why: 'DB_CLIENTS lists every connected client, so a name that is not there is not connected.' },
      ],
    },
    steps: [
      'Press Run. Compare the programs Nautilus needs with the ones that connected.',
      'Add a Run line for the program that is never started.',
      'Fill in `missing`. For each wanted name, look through clients. If you do not find it, add it to absent.',
      'Submit. Your check is tried on other lists, including one with an extra client.',
    ],
    hints: [
      'Copy a Run line and change the program name. pDepthFilter is the one left out.',
      'You need a loop inside a loop. Before the inner one, set `bool found = false;`, and set it to true on a match.',
      'After the inner loop, write `if (!found) { absent.push_back(wanted[i]); }`',
    ],
    cause: { text: 'If names are added several times, push_back is inside the inner loop. For vectors, go back to', lesson: 'masc-029' },
    gained: 'Nautilus’s programs now start together, and you can prove they all arrived.',
    task: {
      kind: 'code',
      file: 'launch.cpp',
      extra,
      starter: cc`// Part of a mission file. Nautilus needs iDepth, pDepthFilter and pHelm.
const char* mission = R"(
ServerHost = localhost
ServerPort = 9000
Community  = nautilus

ProcessConfig = ANTLER
{
  MSBetweenLaunches = 200
  Run = MOOSDB @ NewConsole = false
  Run = iDepth @ NewConsole = false
  Run = pHelm  @ NewConsole = false
}
)";

// Returns the wanted programs that are not in the list of connected clients.
std::vector<std::string> missing(std::vector<std::string> wanted, std::vector<std::string> clients) {
  std::vector<std::string> absent;
  return absent;
}
`,
      solution: cc`// Part of a mission file. Nautilus needs iDepth, pDepthFilter and pHelm.
const char* mission = R"(
ServerHost = localhost
ServerPort = 9000
Community  = nautilus

ProcessConfig = ANTLER
{
  MSBetweenLaunches = 200
  Run = MOOSDB @ NewConsole = false
  Run = iDepth @ NewConsole = false
  Run = pDepthFilter @ NewConsole = false
  Run = pHelm  @ NewConsole = false
}
)";

// Returns the wanted programs that are not in the list of connected clients.
std::vector<std::string> missing(std::vector<std::string> wanted, std::vector<std::string> clients) {
  std::vector<std::string> absent;
  for (int i = 0; i < (int)wanted.size(); i++) {
    bool found = false;
    for (int k = 0; k < (int)clients.size(); k++) {
      if (clients[k] == wanted[i]) {
        found = true;
      }
    }
    if (!found) {
      absent.push_back(wanted[i]);
    }
  }
  return absent;
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "launch.cpp"

typedef std::vector<std::string> Names;
static std::string list(const Names& v) {
  std::string s;
  for (const std::string& n : v) s += (s.empty() ? "" : ", ") + n;
  return s.empty() ? "nobody" : s;
}
static Names sorted(Names v) {
  std::sort(v.begin(), v.end());
  return v;
}
// Starts each Run line, if the teaching version has a program with that name.
static Names launch(bool show) {
  const Names installed = {"MOOSDB", "iDepth", "pDepthFilter", "pHelm", "pLogger"};
  auto runs = teaching::antler(mission);
  bool server = false;
  for (auto& r : runs) server = server || r.program == "MOOSDB";
  CMOOSFileReader file;
  file.SetFile(mission);
  int port = 9000, gap = 0;
  file.GetValue("ServerPort", port);
  for (const std::string& ms : file.every("ANTLER", "MSBetweenLaunches")) gap = std::atoi(ms.c_str());
  if (!server) return {};
  teaching::Database db("localhost", port, "nautilus");
  std::list<CMOOSCommClient> programs;
  for (size_t i = 0; i < runs.size(); ++i) {
    bool there = std::count(installed.begin(), installed.end(), runs[i].program) > 0;
    if (show) std::cout << "  " << i * gap << " ms  " << runs[i].program << (there ? "" : "  not found") << '\n';
    if (!there || runs[i].program == "MOOSDB") continue;
    programs.emplace_back();
    programs.back().Run("localhost", port, runs[i].name);
  }
  return db.names();
}
int main() {
  using namespace masc;
  const Names wanted = {"iDepth", "pDepthFilter", "pHelm"};
  std::cout << "Teaching launcher, not real pAntler.\n";
  Names clients = launch(true);
  std::cout << "Wanted:    " << list(wanted) << "\nConnected: " << list(clients) << "\nYour check says missing: " << list(missing(wanted, clients)) << '\n';
  if (!submitting()) return 0;
  bool all = true;
  for (const std::string& w : wanted) all = all && std::count(clients.begin(), clients.end(), w) == 1;
  check("The mission starts every program", all, "connected: " + list(clients), "Each program needs its own Run line, spelt exactly. Keep the line for MOOSDB.");
  auto test = [](const std::string& name, Names want, Names have, Names expected, const std::string& advice) {
    Names got = missing(want, have);
    check(name, sorted(got) == sorted(expected), "said " + list(got) + ", expected " + list(expected), advice);
  };
  test("Names the one that is missing", {"iGPS", "pNav", "pHelm"}, {"pHelm", "iGPS"}, {"pNav"}, "Look for each wanted name in the whole list of clients.");
  test("An extra client does not hide a gap", {"iDepth", "pHelm"}, {"uXMS", "pHelm"}, {"iDepth"}, "The counts match here. Compare names.");
  test("Nothing is missing when all are there", {"iDepth", "pHelm"}, {"pHelm", "uXMS", "iDepth"}, {}, "The order does not matter. Add a name only after looking through every client.");
  test("An empty list means all are missing", {"iDepth", "pHelm"}, {}, {"iDepth", "pHelm"}, "With no clients, every wanted name is absent.");
  test("A similar name is not a match", {"pHelm"}, {"pHelmIvP"}, {"pHelm"}, "Use == so the whole name has to match.");
}
`,
    },
  },
  {
    id: 'b5',
    will: 'You’ll script a dive as three timed messages, then put a jumbled log back in order.',
    matters: 'This matters because after a dive the log is all you have, and its order tells you what caused what.',
    minutes: '15–20',
    needs: ['b2', 'masc-034'],
    success: 'The script asks for 5 m, 10 m and the surface at the right times, and the log sorts by time whatever the depths are.',
    watch: 'Where does the time in the recording’s name come from?',
    after: 'That time names the whole recording. Inside a log every message has its own time, and that is the one you’ll sort by.',
    explain: [
      'To test the same dive twice you need the same inputs at the same moments. uTimerScript is a MOOS program that posts values on a schedule. The line `event = var=DESIRED_DEPTH, val=5, time=2` asks for 5 m two seconds after the script starts.',
      'Every MOOS message carries the time it was published, in seconds. `GetTime()` reads it. Messages from different programs can reach the logger slightly out of order, so the order of lines in a file is not proof of the order of events.',
      'To sort anything, a program only needs to know which of two items goes first. You’ll write that question as a function. It gets two messages and returns true if the first was published earlier. `const CMOOSMsg& a` means a is the original message and the function may not change it.',
      'If two messages have the same time, neither is earlier, so the answer is false both ways. They then keep the order they had.',
      'This is a teaching version. Real MOOS records with pLogger into a file ending in .alog, and `alogsort -c dive.alog` checks whether its lines are in time order.',
    ],
    predict: {
      ask: 'The log has DESIRED_DEPTH = 0 at 12 s and DESIRED_DEPTH = 10 at 6 s. You sort by value. What does the dive look like?',
      choices: [
        { text: 'Down to 10 m, then up to the surface', why: 'That is the real order. Sorting by value puts 0 first because 0 is smaller.' },
        { text: 'The surface first, then down to 10 m', right: true, why: 'Yes. The climb home would be drawn before the dive.' },
        { text: 'The same either way', why: 'The two orders only agree if the depth never decreases.' },
      ],
    },
    steps: [
      'Press Run. Look at the depths on the chart. The line runs backwards in time because the log is sorted by depth.',
      'Change `earlier` so it compares times.',
      'Fix the script. Nautilus should be asked for 5 m at 2 s, 10 m at 6 s and 0 m at 12 s.',
      'Submit. Your function sorts other logs, including two messages posted at the same moment.',
    ],
    hints: [
      'Messages have a `GetTime()` as well as a `GetDouble()`.',
      'Use <, not <=, so two equal times give false. In the script, the second event needs a new time and there should be a third.',
      '`return a.GetTime() < b.GetTime();` and the line `event = var=DESIRED_DEPTH, val=0, time=12`',
    ],
    cause: { text: 'If only the script checks fail, compare your event lines with the first one, commas included. For times stored with data, go back to', lesson: 'masc-034' },
    gained: 'You can now give Nautilus the same test twice and read back what happened in order.',
    task: {
      kind: 'code',
      file: 'history.cpp',
      extra,
      plot: { x: 'Seconds', y: 'Depth asked for, m', lines: ['DESIRED_DEPTH'] },
      starter: cc`// A script for the timer. Each event posts one value, at a time in seconds.
const char* script = R"(
ProcessConfig = uTimerScript
{
  paused = false
  event = var=DESIRED_DEPTH, val=5, time=2
  event = var=DESIRED_DEPTH, val=10, time=4
}
)";

// True if a was published before b.
bool earlier(const CMOOSMsg& a, const CMOOSMsg& b) {
  return a.GetDouble() < b.GetDouble();
}
`,
      solution: cc`// A script for the timer. Each event posts one value, at a time in seconds.
const char* script = R"(
ProcessConfig = uTimerScript
{
  paused = false
  event = var=DESIRED_DEPTH, val=5, time=2
  event = var=DESIRED_DEPTH, val=10, time=6
  event = var=DESIRED_DEPTH, val=0, time=12
}
)";

// True if a was published before b.
bool earlier(const CMOOSMsg& a, const CMOOSMsg& b) {
  return a.GetTime() < b.GetTime();
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "history.cpp"

typedef std::vector<CMOOSMsg> Log;
// Swaps neighbours until your function says no pair is the wrong way round.
static Log sorted(Log v) {
  for (size_t i = 1; i < v.size(); ++i)
    for (size_t j = i; j > 0 && earlier(v[j], v[j - 1]); --j) std::swap(v[j], v[j - 1]);
  return v;
}
// Posts the events in the student's script. A simple stand-in for uTimerScript.
static Log play() {
  teaching::Community c("Community = nautilus");
  CMOOSCommClient timer;
  timer.Run("localhost", 9000, "uTimerScript");
  CMOOSFileReader file;
  file.SetFile(script);
  for (const std::string& e : file.every("uTimerScript", "event")) {
    std::map<std::string, std::string> part;
    std::istringstream in(e);
    for (std::string s; std::getline(in, s, ',');) {
      size_t at = s.find('=');
      if (at != std::string::npos) part[teaching::lower(teaching::trim(s.substr(0, at)))] = teaching::trim(s.substr(at + 1));
    }
    if (part["var"].empty() || part["val"].empty() || part["time"].empty()) continue;
    c.at(std::atof(part["time"].c_str()), [&timer, part]() mutable { timer.Notify(part["var"], std::atof(part["val"].c_str())); });
  }
  c.run(30);
  return c.db.posts("DESIRED_DEPTH");
}
static std::string tell(const Log& v) {
  std::string s;
  for (const CMOOSMsg& m : v) s += (s.empty() ? "" : ", ") + masc::text(m.GetDouble()) + " m at " + masc::text(m.GetTime()) + " s";
  return s.empty() ? "no posts" : s;
}
int main() {
  using namespace masc;
  auto m = [](double depth, double time) { return teaching::msg("DESIRED_DEPTH", depth, time, "uTimerScript"); };
  Log posts = play();
  // A dive recorded earlier, with its lines mixed up.
  Log dive = sorted({m(0, 12), m(5, 2), m(8, 9), m(10, 6), m(0, 0), m(8, 11)});
  std::cout << "Teaching version of MOOS, not the real one.\nYour script posts: " << tell(posts) << "\nThe recorded dive, in your order: " << tell(dive) << '\n';
  bool order = true;
  for (size_t i = 0; i < dive.size(); ++i) {
    row(dive[i].GetTime(), dive[i].GetDouble(), dive[i].GetDouble());
    order = order && (!i || dive[i - 1].GetTime() <= dive[i].GetTime());
  }
  say(order ? "The recorded dive runs forward in time, from " + text(dive.front().GetTime()) + " s to " + text(dive.back().GetTime()) + " s." : "The line goes back in time, so this is not the order the messages were sent in.");
  if (!submitting()) return 0;
  auto at = [&](double depth, double time) {
    bool there = false;
    for (const CMOOSMsg& p : posts) there = there || (nearly(p.GetDouble(), depth) && nearly(p.GetTime(), time));
    return there;
  };
  check("The script asks for 5 m at 2 s", at(5, 2), tell(posts), "Keep the first event as it was.");
  check("The script asks for 10 m at 6 s", at(10, 6), tell(posts), "Change the time of the second event.");
  check("The script brings Nautilus up at 12 s", at(0, 12), tell(posts), "Add a third event with val=0 and time=12.");
  check("The script posts three times", posts.size() == 3, text(posts.size()) + " posts", "One event for each change of depth.");
  auto sorts = [](const std::string& name, const Log& given, const Log& want, const std::string& advice) {
    Log got = sorted(given);
    check(name, tell(got) == tell(want), tell(got), advice);
  };
  sorts("Sorts by time, not by depth", {m(3, 8), m(7, 1), m(5, 4)}, {m(7, 1), m(5, 4), m(3, 8)}, "Compare GetTime.");
  sorts("Small differences in time count", {m(1, 4.75), m(2, 4.25), m(3, 4.5)}, {m(2, 4.25), m(3, 4.5), m(1, 4.75)}, "Compare the times in full. Do not turn them into whole numbers.");
  sorts("Messages at the same moment keep their order", {m(9, 5), m(2, 5), m(4, 1)}, {m(4, 1), m(9, 5), m(2, 5)}, "Two equal times should give false. Use <.");
}
`,
    },
  },
  {
    id: 'b6',
    will: 'You’ll free two programs that are waiting for each other, and name the message that did it.',
    matters: 'This matters because a healthy pair of programs can sit silent for ever if each one only answers.',
    minutes: '10–15',
    needs: ['b3', 'b5'],
    success: 'One message from you keeps both relays going, and your search finds who sent the first one in any log.',
    watch: 'Thread A holds X. What is it waiting for, and who has it?',
    after: 'The video is about threads that each hold something the other needs. Two relays hold nothing. Each is waiting for a message that nobody has sent, so this is a stalemate and not a deadlock.',
    explain: [
      'pXRelay is a small MOOS program for learning. It waits for one variable, and each time that variable arrives it posts a count of its messages on another.',
      'Start two of them facing each other. pXRelay_East waits for EAST and posts WEST. pXRelay_West waits for WEST and posts EAST. Both connect, and then nothing happens, because each one speaks only when spoken to.',
      'One message breaks it. Post EAST = 9 and the first relay posts WEST = 1. It sends 1, not 9, because it has heard one message. That wakes the second relay, and they carry on by themselves. You need one message, not a stream of them.',
      'To explain a stalemate afterwards, read the log from the start. The cause is the first EAST or WEST message, and its source names the program that sent it. Other variables in the log have nothing to do with it.',
      'You have seen this on a network when both ends listen and neither calls. This page runs a teaching copy of pXRelay. On a real install, `pAntler relay.moos` from the course kit starts both, and `uPokeDB relay.moos EAST=9` frees them.',
    ],
    predict: {
      ask: 'You post EAST = 9. What does pXRelay_East post on WEST?',
      choices: [
        { text: '9', why: 'The relay does not pass your number on. It counts messages.' },
        { text: '1', right: true, why: 'Yes. It has heard one message so far.' },
        { text: 'Nothing until WEST arrives', why: 'It is waiting for EAST, and you have sent that.' },
      ],
    },
    steps: [
      'Press Run. Both relays are connected. Look at how many messages each has posted after 10 seconds.',
      'In `start`, publish one message that one of the relays is waiting for.',
      'Fix `whoStarted`. It should skip other variables and return the source of the first EAST or WEST message.',
      'Submit. Your search is tried on other logs.',
    ],
    hints: [
      'The value does not matter. The name does.',
      'In `whoStarted`, loop through posts and test the key. || means or.',
      '`if (posts[i].GetKey() == "EAST" || posts[i].GetKey() == "WEST") { return posts[i].GetSource(); }` and after the loop `return "";`',
    ],
    cause: { text: 'If nothing moves, the name you posted is not one that a relay asked for. For checking a poke arrived, go back to', lesson: 'b3' },
    gained: 'You can now tell a silent program from a broken one, and get it talking.',
    task: {
      kind: 'code',
      file: 'relay.cpp',
      extra,
      starter: cc`// pXRelay_East waits for EAST and posts WEST.
// pXRelay_West waits for WEST and posts EAST.

// Runs once, after both relays have connected.
void start(CMOOSCommClient& comms) {
}

// posts is a log, oldest first, and is never empty.
// Returns the source of the first EAST or WEST message, or "" if there is none.
std::string whoStarted(std::vector<CMOOSMsg> posts) {
  return posts[0].GetSource();
}
`,
      solution: cc`// pXRelay_East waits for EAST and posts WEST.
// pXRelay_West waits for WEST and posts EAST.

// Runs once, after both relays have connected.
void start(CMOOSCommClient& comms) {
  comms.Notify("EAST", 9.0);
}

// posts is a log, oldest first, and is never empty.
// Returns the source of the first EAST or WEST message, or "" if there is none.
std::string whoStarted(std::vector<CMOOSMsg> posts) {
  for (int i = 0; i < (int)posts.size(); i++) {
    if (posts[i].GetKey() == "EAST" || posts[i].GetKey() == "WEST") {
      return posts[i].GetSource();
    }
  }
  return "";
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "relay.cpp"

// A teaching copy of pXRelay. It posts one count for every message it hears.
class Relay : public CMOOSApp {
 public:
  std::string in, out;
  int heard = 0, sent = 0;
  Relay(const std::string& i, const std::string& o) : in(i), out(o) {}
  bool OnConnectToServer() override { return Register(in, 0); }
  bool OnNewMail(MOOSMSG_LIST& mail) override {
    for (CMOOSMsg& m : mail) if (m.GetKey() == in) ++heard;
    return true;
  }
  bool Iterate() override {
    while (sent < heard) Notify(out, ++sent);
    return true;
  }
};
int main() {
  using namespace masc;
  teaching::Community c("Community = nautilus");
  Relay east("EAST", "WEST"), west("WEST", "EAST");
  c.launch(east, "pXRelay_East");
  c.run(0.1);
  c.launch(west, "pXRelay_West");
  CMOOSCommClient you;
  you.Run("localhost", 9000, "uPokeDB");
  c.at(1, [&] { start(you); });
  c.run(11);
  int mine = 0;
  for (const CMOOSMsg& m : c.db.history) mine += m.GetSource() == "uPokeDB";
  std::cout << "Teaching copies of pXRelay, not the real program.\nAfter 10 seconds pXRelay_East has posted " << east.sent << " times and pXRelay_West " << west.sent << " times.\n";
  std::cout << "First messages in the log:\n";
  for (size_t i = 0; i < c.db.history.size() && i < 7; ++i) {
    const CMOOSMsg& m = c.db.history[i];
    std::cout << "  " << m.GetTime() << " s  " << m.GetKey() << " = " << (m.IsDouble() ? text(m.GetDouble()) : m.GetString()) << "  from " << m.GetSource() << '\n';
  }
  std::cout << "Your answer for who started it: " << (whoStarted(c.db.history).empty() ? "nobody" : whoStarted(c.db.history)) << '\n';
  if (!submitting()) return 0;
  check("Both relays keep going", east.sent > 5 && west.sent > 5, text(east.sent) + " and " + text(west.sent) + " posts in 10 s", "Publish EAST or WEST once in start. Nothing else will wake them.");
  check("One message is enough", mine == 1, text(mine) + (mine == 1 ? " message" : " messages") + " from you", "The relays keep each other going, so send exactly one.");
  auto m = teaching::msg;
  auto asks = [](const std::string& name, const std::vector<CMOOSMsg>& log, const std::string& want, const std::string& advice) {
    std::string got = whoStarted(log);
    check(name, got == want, "said " + (got.empty() ? "nobody" : got) + ", expected " + (want.empty() ? "nobody" : want), advice);
  };
  asks("Finds your message in this run", c.db.history, "uPokeDB", "Skip the variables that no relay uses.");
  asks("Skips other traffic", {m("DB_UPTIME", 1, 1, "MOOSDB_nautilus"), m("NAV_DEPTH", 4, 1, "iDepth"), m("WEST", 3, 2, "uTimerScript"), m("EAST", 1, 2.2, "pXRelay_West")}, "uTimerScript", "Return at the first EAST or WEST message.");
  asks("Finds it at the very start", {m("EAST", 0, 0, "uPokeDB"), m("WEST", 1, 0.2, "pXRelay_East")}, "uPokeDB", "Start looking at number 0.");
  asks("A log with no relay messages gives nobody", {m("NAV_DEPTH", 4, 1, "iDepth"), m("NAV_HEADING", 90, 1, "iCompass")}, "", "After the loop, return an empty text.");
}
`,
    },
  },
  {
    id: 'masc-080',
    will: 'You’ll keep a program’s subscriptions alive through a broken connection.',
    matters: 'This matters because a program that reconnects without asking again runs on with old numbers.',
    minutes: '15–20',
    needs: ['l3', 'masc-035'],
    success: 'Depth and heading both keep arriving after every break, not only the first time.',
    watch: 'How does a listener tell the publisher that it wants to be notified?',
    after: 'In the video the publisher keeps the list of listeners. In MOOS the database keeps it, and it crosses you off when your connection drops.',
    explain: [
      'Real MOOS programs are built on a class called CMOOSApp. It already knows how to connect and keep time. You write only the parts that differ.',
      '`class NavWatch : public CMOOSApp` makes NavWatch a kind of CMOOSApp, with everything CMOOSApp has. This is called inheritance. The word override marks a function that replaces one of the originals. You never call these functions. CMOOSApp calls yours at the right moment.',
      'OnStartUp runs once, when the program starts. OnConnectToServer runs every time a connection is made, and that includes reconnecting.',
      'When a client disconnects, MOOSDB forgets what it asked for. The program then reconnects, looks healthy and receives nothing. So `Register` belongs in OnConnectToServer.',
      'When you register for a variable that already has a value, MOOSDB sends you the latest one straight away. After a break you get the current depth without waiting for the next post.',
      'This page is a teaching version, where the lesson breaks the connection for you. Real MOOS reconnects by itself and then calls OnConnectToServer in the same way.',
    ],
    predict: {
      ask: 'A program registers for NAV_DEPTH in OnStartUp only. The connection drops for a second and comes back. What happens next?',
      choices: [
        { text: 'Depth carries on', why: 'MOOSDB dropped the request when the client left, and OnStartUp does not run again.' },
        { text: 'The program stops', why: 'It keeps running and is connected. That is why the fault is hard to see.' },
        { text: 'The program runs but gets no depth', right: true, why: 'Yes. It holds the last depth from before the break.' },
      ],
    },
    steps: [
      'Press Run. The connection breaks from 10 to 12 seconds. Watch both lines after that.',
      'Move the two `Register` lines to the function that runs on every connection.',
      'Run again. Both counts should climb after the break.',
      'Submit. There is a second break, and each variable is checked.',
    ],
    hints: [
      'Read the comment above each function and ask which one runs again at 12 seconds.',
      'OnConnectToServer is empty at the moment. OnStartUp can be left with only its return.',
      'Put `Register("NAV_DEPTH", 0);` and `Register("NAV_HEADING", 0);` before `return true;` in OnConnectToServer.',
    ],
    cause: { text: 'If one line climbs and the other is flat, only one variable was moved. For classes, go back to', lesson: 'masc-035' },
    gained: 'Nautilus’s programs can now lose a connection and pick up where they left off.',
    task: {
      kind: 'code',
      file: 'watch.cpp',
      extra,
      plot: { x: 'Seconds', y: 'Messages received', lines: ['NAV_DEPTH', 'NAV_HEADING'] },
      starter: cc`// Counts the depth and heading messages it receives.
class NavWatch : public CMOOSApp {
 public:
  int depths = 0;
  int headings = 0;

  // Runs every time a connection is made.
  bool OnConnectToServer() override {
    return true;
  }

  // Runs once, when the program starts.
  bool OnStartUp() override {
    Register("NAV_DEPTH", 0);
    Register("NAV_HEADING", 0);
    return true;
  }

  // Runs when there is mail. Each msg is one message.
  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH") {
        depths = depths + 1;
      }
      if (msg.GetKey() == "NAV_HEADING") {
        headings = headings + 1;
      }
    }
    return true;
  }
};
`,
      solution: cc`// Counts the depth and heading messages it receives.
class NavWatch : public CMOOSApp {
 public:
  int depths = 0;
  int headings = 0;

  // Runs every time a connection is made.
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    Register("NAV_HEADING", 0);
    return true;
  }

  // Runs once, when the program starts.
  bool OnStartUp() override {
    return true;
  }

  // Runs when there is mail. Each msg is one message.
  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH") {
        depths = depths + 1;
      }
      if (msg.GetKey() == "NAV_HEADING") {
        headings = headings + 1;
      }
    }
    return true;
  }
};
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "watch.cpp"

int main() {
  using namespace masc;
  teaching::Community c("ProcessConfig = pNavWatch\n{\n  AppTick = 4\n}\n");
  CMOOSCommClient iDepth, iCompass;
  iDepth.Run("localhost", 9000, "iDepth");
  iCompass.Run("localhost", 9000, "iCompass");
  // Two messages a second from each sensor, for 40 seconds.
  for (int i = 1; i <= 80; ++i)
    c.at(i * 0.5, [&] {
      iDepth.Notify("NAV_DEPTH", 10 + MOOSTime() / 10);
      iCompass.Notify("NAV_HEADING", 90.0);
    });
  NavWatch app;
  c.launch(app, "pNavWatch");
  for (double t : {10.1, 25.1}) {
    c.at(t, [&] { c.cut(app); });
    c.at(t + 2, [&] { c.restore(app); });
  }
  int d[4], h[4], k = 0;
  for (int t = 0; t <= 40; ++t) {
    c.run(t);
    row(t, app.depths, app.headings);
    if (t == 10 || t == 13 || t == 25 || t == 40) d[k] = app.depths, h[k++] = app.headings;
  }
  std::string words = "From 13 s to 25 s, after the first break, " + text(d[2] - d[1]) + " depths and " + text(h[2] - h[1]) + " headings arrived.";
  std::cout << "Teaching version of MOOS, not the real one.\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  auto got = [](const std::string& name, int n, int low, int high, const std::string& advice) {
    check(name, n >= low && n <= high, text(n) + " messages, expected " + (low == high ? text(low) : text(low) + " to " + text(high)), advice);
  };
  got("Depth arrives before any break", d[0], 19, 21, "Register for NAV_DEPTH when the connection is made.");
  got("Heading arrives before any break", h[0], 19, 21, "Register for NAV_HEADING when the connection is made.");
  got("Depth arrives after a break", d[2] - d[1], 23, 25, "OnStartUp does not run again. Register in OnConnectToServer.");
  got("Heading arrives after a break", h[2] - h[1], 23, 25, "Each variable has to be registered again, not only depth.");
  got("Both arrive after a second break", std::min(d[3] - d[2], h[3] - h[2]), 24, 30, "OnConnectToServer runs for every connection, so do not limit it to the first.");
}
`,
    },
  },
  {
    id: 'l4',
    will: 'You’ll write a MOOS program that turns depth messages into a rate of descent.',
    matters: 'This matters because no sensor on Nautilus measures how fast it is sinking, so a program has to work it out.',
    minutes: '20–30',
    needs: ['masc-022', 'masc-080'],
    success: 'DEPTH_RATE is right for dives and climbs, even when readings come at uneven times.',
    watch: 'What does the timer callback do each time it runs?',
    after: 'The video’s ROS 2 program publishes a greeting with a counter. Yours listens first, then publishes something new it has worked out. In MOOS the publish call is `Notify`.',
    explain: [
      'Most programs on a vehicle do the same three things. They take in mail, work something out and publish the answer for others.',
      'DEPTH_RATE is the change in depth divided by the change in time, in metres per second. Depth is positive down, so a positive rate means sinking. From 12.0 m at 4.0 s to 12.6 m at 5.5 s is 0.6 ÷ 1.5 = 0.4 m/s.',
      'Use the time in each message, not the tick of your program. Sensors miss readings, and mail can wait for you. `msg.GetTime()` says when the depth was true.',
      'You need two readings before there is a rate, so the first publishes nothing. The same message can also arrive twice after a reconnect. The time difference is then zero, and dividing by it would give infinity.',
      'Keep the last depth and time as private members so they survive until the next message.',
      'This page is a teaching version. A real program also needs a main that calls `app.Run("pDepthRate", "nautilus.moos")`, and it is built with CMake against the MOOS library.',
    ],
    equation: ['\\dot{d}=\\frac{d_2-d_1}{t_2-t_1}', 'Depth rate equals the later depth minus the earlier depth, divided by the later time minus the earlier time.'],
    predict: {
      ask: 'Depth goes from 20 m at 10 s to 17 m at 15 s. What is DEPTH_RATE?',
      choices: [
        { text: '−0.6 m/s', right: true, why: 'Yes. −3 ÷ 5. It is negative because Nautilus is climbing.' },
        { text: '0.6 m/s', why: 'The size is right, but the depth went down in value. Take the earlier depth from the later one.' },
        { text: '−3 m/s', why: 'That is the change in depth. It took 5 seconds, so divide by 5.' },
      ],
    },
    steps: [
      'Press Run. Compare your rate with the true one. Notice the first value, and the steps where readings are far apart.',
      'Divide by the time between the two messages, using `msg.GetTime()`.',
      'Publish only when there is an earlier reading and the time has moved on. Keep this depth and time for next time.',
      'Submit. It is tested on a climb, a level run and a repeated message.',
    ],
    hints: [
      'lastTime is there but never used. It should work in the same way as lastDepth.',
      'started is false until the first reading. Set it to true after you have stored that reading.',
      '`if (started && time > lastTime) { Notify("DEPTH_RATE", (depth - lastDepth) / (time - lastTime)); }` and then store depth, time and started.',
    ],
    cause: { text: 'If the sign is right and the size is wrong, check what you divide by. For rates, go back to', lesson: 'masc-022' },
    gained: 'Nautilus can now tell every other program how fast it is sinking or climbing.',
    task: {
      kind: 'code',
      file: 'depth_rate.cpp',
      extra,
      plot: { x: 'Seconds', y: 'Depth rate, m/s', lines: ['DEPTH_RATE', 'True rate'] },
      starter: cc`// Publishes DEPTH_RATE in metres per second. Positive means sinking.
class DepthRate : public CMOOSApp {
 public:
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH" && msg.IsDouble()) {
        double depth = msg.GetDouble();
        Notify("DEPTH_RATE", depth - lastDepth);
        lastDepth = depth;
      }
    }
    return true;
  }

 private:
  bool started = false;   // true once there has been a reading
  double lastDepth = 0;   // metres
  double lastTime = 0;    // seconds
};
`,
      solution: cc`// Publishes DEPTH_RATE in metres per second. Positive means sinking.
class DepthRate : public CMOOSApp {
 public:
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH" && msg.IsDouble()) {
        double depth = msg.GetDouble();
        double time = msg.GetTime();
        if (started && time > lastTime) {
          Notify("DEPTH_RATE", (depth - lastDepth) / (time - lastTime));
        }
        started = true;
        lastDepth = depth;
        lastTime = time;
      }
    }
    return true;
  }

 private:
  bool started = false;   // true once there has been a reading
  double lastDepth = 0;   // metres
  double lastTime = 0;    // seconds
};
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "depth_rate.cpp"

struct Reading { double time, depth; };
// Sends the readings to the program and returns every DEPTH_RATE it posts.
static std::vector<double> trial(const std::vector<Reading>& readings) {
  teaching::Community c("ProcessConfig = pDepthRate\n{\n  AppTick = 4\n}\n");
  CMOOSCommClient iDepth;
  iDepth.Run("localhost", 9000, "iDepth");
  DepthRate app;
  c.launch(app, "pDepthRate");
  double last = 0;
  for (const Reading& r : readings) {
    last = std::max(last + 0.01, r.time);
    c.at(last, [&iDepth, r] { iDepth.Notify("NAV_DEPTH", r.depth, r.time); });
  }
  c.run(last + 2);
  std::vector<double> out;
  for (const CMOOSMsg& m : c.db.posts("DEPTH_RATE")) out.push_back(m.GetDouble());
  return out;
}
static std::string list(const std::vector<double>& v) {
  std::string s;
  for (double x : v) s += (s.empty() ? "" : ", ") + masc::text(std::round(x * 1000) / 1000);
  return s.empty() ? "nothing" : s + " m/s";
}
int main() {
  using namespace masc;
  // Dive at 0.5 m/s, hold, then climb at 0.3 m/s. The gaps between readings are uneven.
  std::vector<Reading> dive;
  double depth = 10;
  const double gaps[] = {0.5, 1, 0.5, 1.5, 0.5, 2, 0.5, 1};
  for (double t = 1, i = 0; t < 31; t += gaps[(int)i++ % 8]) {
    if (!dive.empty()) {
      double before = dive.back().time;
      for (double s = before; s < t - 1e-9; s += 0.5) depth += 0.5 * (s < 11 ? 0.5 : s < 18 ? 0 : -0.3);
    }
    dive.push_back({t, depth});
  }
  std::vector<double> rates = trial(dive);
  size_t skip = dive.size() - std::min(dive.size(), rates.size());
  double worst = 0;
  for (size_t i = skip; i < dive.size(); ++i) {
    double truth = i ? (dive[i].depth - dive[i - 1].depth) / (dive[i].time - dive[i - 1].time) : 0;
    row(dive[i].time, rates[i - skip], truth);
    worst = std::max(worst, std::fabs(rates[i - skip] - truth));
  }
  std::cout << "Teaching version of MOOS, not the real one.\n" << dive.size() << " depth messages in, " << rates.size() << " rates out.\nFirst rates: " << list({rates.begin(), rates.begin() + std::min<size_t>(4, rates.size())}) << '\n';
  say(rates.empty() ? "DEPTH_RATE was never published." : "The largest error in DEPTH_RATE is " + text(std::round(worst * 100) / 100) + " m/s.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<Reading>& given, const std::vector<double>& want, const std::string& advice) {
    std::vector<double> got = trial(given);
    bool ok = got.size() == want.size();
    for (size_t i = 0; ok && i < got.size(); ++i) ok = nearly(got[i], want[i], 0.001);
    check(name, ok, "published " + list(got) + ", expected " + list(want), advice);
  };
  test("The first reading publishes nothing", {{5, 12}}, {}, "There is nothing to compare it with yet. Use started.");
  test("A dive is positive", {{1, 10}, {2, 10.5}, {3, 11}}, {0.5, 0.5}, "Later depth minus earlier depth, divided by the time between them.");
  test("A climb is negative", {{1, 20}, {6, 17}}, {-0.6}, "Later depth minus earlier depth, divided by the time between them.");
  test("Uneven gaps are measured", {{1, 10}, {1.5, 10.2}, {4.5, 11.4}}, {0.4, 0.4}, "Divide by the difference between the two message times.");
  test("Staying level gives zero", {{1, 8}, {2, 8}}, {0}, "No change in depth is still a result, so publish it.");
  test("A repeated message is not divided by zero", {{1, 10}, {2, 11}, {2, 11}, {3, 12}}, {1, 1}, "If the time has not moved on, publish nothing.");
}
`,
    },
  },
  {
    id: 'masc-082',
    will: 'You’ll average a sensor that is faster than your program, and stay quiet when it is slower.',
    matters: 'This matters because messages and program ticks run at different rates, and the wrong one in charge loses or invents data.',
    minutes: '15–20',
    needs: ['masc-028', 'l4'],
    success: 'Every reading goes into one mean, each result comes from new mail only, and no mail means no result.',
    watch: 'What does spin have to do with the timer callback being called?',
    after: 'In ROS 2 each message and each timer has its own callback. In MOOS one tick does both jobs, first OnNewMail with all the waiting mail, then Iterate.',
    explain: [
      'A MOOS program has a tick rate called AppTick, in ticks per second. At each tick it collects its mail. If there is any, OnNewMail gets all of it as one list. Then Iterate runs, with or without mail.',
      'The sensor does not wait for your tick. With AppTick = 2 and a sensor sending 10 messages a second, each list holds 5. If you keep only the last one, you throw away 80% of the data.',
      'The other way round, AppTick = 4 and one message a second, three ticks out of four have no mail. If Iterate publishes anyway, it repeats an old number with a new time, and other programs take it for a fresh measurement.',
      'So give each function its own job. OnNewMail adds up what came. Iterate publishes the mean if there is one, then clears the sum and count for the next list.',
      'A radio receiver does the same when it fills a buffer between reads. This page is a teaching version that runs both rates on simulated time. Real MOOS can also be set to run as soon as mail arrives.',
    ],
    predict: {
      ask: 'AppTick is 5 and the sensor sends 20 messages a second. How many messages are in each list?',
      choices: [
        { text: '1', why: 'Mail is not delivered one at a time. Everything since the last tick comes together.' },
        { text: '4', right: true, why: 'Yes. 20 messages ÷ 5 ticks is 4 in each list.' },
        { text: '100', why: 'That is 20 × 5. Divide the messages in a second by the ticks in a second.' },
      ],
    },
    steps: [
      'Press Run. Read the table of ticks. The mean should be 12 each time, and the starter gets something else.',
      'In OnNewMail, add each depth to sum and add 1 to count.',
      'In Iterate, publish only if count is more than 0. Then set sum and count back to 0.',
      'Submit. It is tested with a fast sensor, a slow one and a silent one.',
    ],
    hints: [
      'sum and count are replaced by every message. They should grow.',
      'The part that publishes needs an if around it, and the reset goes inside the same if.',
      '`if (count > 0) { Notify("DEPTH_MEAN", sum / count); sum = 0; count = 0; }`',
    ],
    cause: { text: 'If each mean drifts towards old values, sum and count are not being reset. For adding up a batch, go back to', lesson: 'masc-028' },
    gained: 'Nautilus can now use every reading, whatever rate its programs run at.',
    task: {
      kind: 'code',
      file: 'average.cpp',
      extra,
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['DEPTH_MEAN', 'NAV_DEPTH'] },
      starter: cc`// Publishes DEPTH_MEAN, the average of the depths that came since the last tick.
class DepthMean : public CMOOSApp {
 public:
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  // Runs at a tick, but only if there is mail.
  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      sum = msg.GetDouble();
      count = 1;
    }
    return true;
  }

  // Runs at every tick, after the mail.
  bool Iterate() override {
    Notify("DEPTH_MEAN", sum / count);
    return true;
  }

 private:
  double sum = 0;   // metres
  int count = 0;
};
`,
      solution: cc`// Publishes DEPTH_MEAN, the average of the depths that came since the last tick.
class DepthMean : public CMOOSApp {
 public:
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  // Runs at a tick, but only if there is mail.
  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      sum = sum + msg.GetDouble();
      count = count + 1;
    }
    return true;
  }

  // Runs at every tick, after the mail.
  bool Iterate() override {
    if (count > 0) {
      Notify("DEPTH_MEAN", sum / count);
      sum = 0;
      count = 0;
    }
    return true;
  }

 private:
  double sum = 0;   // metres
  int count = 0;
};
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "average.cpp"

struct Trace { std::vector<CMOOSMsg> in, out; };
// Sends the depths one after another, every gap seconds, to a program with this many ticks a second.
static Trace trial(const std::vector<double>& depths, double gap, int tick, double until) {
  teaching::Community c("ProcessConfig = pDepthMean\n{\n  AppTick = " + masc::text(tick) + "\n}\n");
  CMOOSCommClient iDepth;
  iDepth.Run("localhost", 9000, "iDepth");
  DepthMean app;
  c.launch(app, "pDepthMean");
  for (size_t i = 0; i < depths.size(); ++i) c.at((i + 1) * gap, [&iDepth, &depths, i] { iDepth.Notify("NAV_DEPTH", depths[i]); });
  c.run(until);
  return {c.db.posts("NAV_DEPTH"), c.db.posts("DEPTH_MEAN")};
}
static std::string list(const std::vector<CMOOSMsg>& v) {
  std::string s;
  for (size_t i = 0; i < v.size() && i < 8; ++i) s += (i ? ", " : "") + masc::text(std::round(v[i].GetDouble() * 1000) / 1000);
  return (s.empty() ? "nothing" : s) + (v.size() > 8 ? " and " + masc::text(v.size() - 8) + " more" : "");
}
int main() {
  using namespace masc;
  // The true depth is 12 m. The sensor repeats the same five errors.
  std::vector<double> wave;
  for (int i = 0; i < 60; ++i) wave.push_back(12 + std::vector<double>{-2, 0.5, -1, 0.5, 2}[i % 5]);
  Trace t = trial(wave, 0.1, 2, 6);
  std::cout << "Teaching version of MOOS, not the real one.\nSensor 10 messages a second, program 2 ticks a second.\n  tick   messages   DEPTH_MEAN\n";
  size_t at = 0;
  for (int k = 1; k <= 12; ++k) {
    int n = 0;
    for (const CMOOSMsg& m : t.in) n += m.GetTime() > (k - 1) * 0.5 + 1e-6 && m.GetTime() <= k * 0.5 + 1e-6;
    std::string mean = "none";
    for (const CMOOSMsg& m : t.out) if (nearly(m.GetTime(), k * 0.5, 1e-6)) mean = text(m.GetDouble());
    if (k <= 6) std::cout << "  " << k * 0.5 << " s    " << n << "          " << mean << '\n';
  }
  double worst = 0;
  for (const CMOOSMsg& m : t.in) {
    while (at + 1 < t.out.size() && t.out[at + 1].GetTime() <= m.GetTime() + 1e-6) ++at;
    if (t.out.empty() || t.out[at].GetTime() > m.GetTime() + 1e-6) continue;
    row(m.GetTime(), t.out[at].GetDouble(), m.GetDouble());
    worst = std::max(worst, std::fabs(t.out[at].GetDouble() - 12));
  }
  say(t.out.empty() ? "DEPTH_MEAN was never published." : "The true depth is 12 m. DEPTH_MEAN is wrong by up to " + text(std::round(worst * 100) / 100) + " m.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const Trace& t, const std::vector<double>& want, const std::string& advice) {
    bool ok = t.out.size() == want.size();
    for (size_t i = 0; ok && i < want.size(); ++i) ok = nearly(t.out[i].GetDouble(), want[i], 0.001);
    std::string s;
    for (double w : want) s += (s.empty() ? "" : ", ") + text(w);
    check(name, ok, "published " + list(t.out) + ", expected " + (s.empty() ? "nothing" : s), advice);
  };
  test("A fast sensor: every reading is in the mean", trial({10, 12, 11, 13, 14, 20, 20, 21, 20, 19}, 0.1, 2, 1), {12, 20}, "Add to sum and count for each message.");
  test("A slow sensor: one result for each reading", trial({5, 6, 7}, 1, 4, 4), {5, 6, 7}, "Most ticks have no mail. Publish only when count is more than 0.");
  test("A silent sensor: no result", trial({}, 1, 4, 3), {}, "With no mail there is nothing to average, so publish nothing.");
  test("Each mean starts again", trial({0, 0, 10, 10}, 0.25, 2, 1), {0, 10}, "Set sum and count back to 0 after you publish.");
  test("Readings either side of zero", trial({-0.5, 0.5, -0.25, -0.75}, 0.25, 2, 1), {0, -0.5}, "A mean of zero is a real result. Test count, not sum.");
}
`,
    },
  },
  {
    id: 'tester',
    will: 'You’ll catch a depth that is out of date and measure how much of each tick your program uses.',
    matters: 'This matters because a right answer that comes too late steers Nautilus on the past.',
    minutes: '20–30',
    needs: ['masc-034', 'masc-082'],
    success: 'Old depth is reported by its own time, and the share of the tick is right at any tick rate.',
    watch: 'In the kitchen, which job must happen on time, and which one can wait?',
    after: 'The video is about a real-time operating system, which plans its work around deadlines. MOOS on ordinary Linux makes no such promise, so you measure the timing instead.',
    explain: [
      'A program can be right and still fail, by using old input or by taking too long. Both can be tested while it runs.',
      'Age is the time now minus the time on the message. Use `msg.GetTime()`, not the moment it reached you. A depth that was held up for 3 seconds on the way is 3 seconds old when it arrives, and it only looks new.',
      'A program with AppTick = 4 has 1 ÷ 4 = 0.25 s for each tick. That is its budget. If its work takes 0.05 s it uses 0.05 ÷ 0.25 = 0.2 of the tick. Above 1 the next tick starts late, mail piles up and everything it publishes is late too.',
      'To measure it, note `MOOSTime()` before the work and again after. `GetAppFreq()` gives the ticks per second, so used time multiplied by it is the share.',
      'Time on this page is simulated, and the work is a stand-in that moves the clock forward. Real programs built on MOOS-IvP’s AppCastingMOOSApp publish variables ending in _ITER_LEN and _ITER_GAP for the same purpose.',
    ],
    equation: ['s=\\frac{t_{\\rm used}}{1/f}=t_{\\rm used}\\,f', 'The share of the tick s equals the time used divided by the length of a tick, which is the time used multiplied by the tick rate f.'],
    predict: {
      ask: 'AppTick is 4 and the work takes 0.1 s. What share of the tick is used?',
      choices: [
        { text: '0.1', why: 'That is the time in seconds. A tick is 0.25 s, so compare it with that.' },
        { text: '0.4', right: true, why: 'Yes. 0.1 ÷ 0.25, or 0.1 × 4.' },
        { text: '2.5', why: 'That is 0.25 ÷ 0.1, which is upside down. It would grow as the work gets shorter.' },
      ],
    },
    steps: [
      'Press Run. Some jobs take longer than a tick, but the line never reaches 1. The depth stops at 6 s and is never called stale.',
      'Store the time on the message, not the time it arrived. Then publish DEPTH_STALE as 1 when that is more than 2 seconds ago.',
      'Turn the time used into a share of the tick.',
      'Submit. One test delivers every depth 3 seconds late, and another uses a faster tick.',
    ],
    hints: [
      'There are three lines to look at. One is in OnNewMail and two are in Iterate.',
      'Use an if and an else, so one of 1 or 0 is published on every tick.',
      '`lastTime = msg.GetTime();`, `if (start - lastTime > 2)` and `Notify("TICK_USED", used * GetAppFreq());`',
    ],
    cause: { text: 'If only the late depth is missed, lastTime still holds the time of arrival. For the age of a sample, go back to', lesson: 'masc-034' },
    gained: 'Nautilus can now tell when its depth is old and when a program is overloaded.',
    task: {
      kind: 'code',
      file: 'budget.cpp',
      extra,
      plot: { x: 'Seconds', y: 'Share of the tick', lines: ['TICK_USED', 'The whole tick'] },
      starter: cc`// Tests the depth input and its own timing.
// work() is given. It is a slow job that takes a different time on each tick.
class DepthTester : public CMOOSApp {
 public:
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH") {
        lastTime = MOOSTime();
      }
    }
    return true;
  }

  bool Iterate() override {
    double start = MOOSTime();

    // 1 when the newest depth is more than 2 seconds old, or 0 when it is fresh.
    Notify("DEPTH_STALE", 0.0);

    work();

    // The share of the tick that work() used. 1 means all of it.
    double used = MOOSTime() - start;
    Notify("TICK_USED", used);
    return true;
  }

 private:
  double lastTime = 0;   // seconds
};
`,
      solution: cc`// Tests the depth input and its own timing.
// work() is given. It is a slow job that takes a different time on each tick.
class DepthTester : public CMOOSApp {
 public:
  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH") {
        lastTime = msg.GetTime();
      }
    }
    return true;
  }

  bool Iterate() override {
    double start = MOOSTime();

    // 1 when the newest depth is more than 2 seconds old, or 0 when it is fresh.
    if (start - lastTime > 2) {
      Notify("DEPTH_STALE", 1.0);
    } else {
      Notify("DEPTH_STALE", 0.0);
    }

    work();

    // The share of the tick that work() used. 1 means all of it.
    double used = MOOSTime() - start;
    Notify("TICK_USED", used * GetAppFreq());
    return true;
  }

 private:
  double lastTime = 0;   // seconds
};
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"

static std::vector<double> jobs;
static size_t job = 0;
// Moves the simulated clock forward, as a slow calculation would.
static void work() {
  if (!jobs.empty()) teaching::spend(jobs[job++ % jobs.size()]);
}
#include "budget.cpp"

struct Trace { std::vector<CMOOSMsg> stale, used; };
// Two depths a second from 0.5 s, except between quiet and back. late is how long each one takes to arrive.
static Trace trial(int tick, std::vector<double> times, double quiet, double back, double late, double until) {
  jobs = times;
  job = 0;
  teaching::Community c("ProcessConfig = pDepthTester\n{\n  AppTick = " + masc::text(tick) + "\n}\n");
  CMOOSCommClient iDepth;
  iDepth.Run("localhost", 9000, "iDepth");
  DepthTester app;
  c.launch(app, "pDepthTester");
  for (double t = 0.5; t <= until; t += 0.5)
    if (t <= quiet || t >= back) c.at(t + late, [&iDepth, t] { iDepth.Notify("NAV_DEPTH", 12.0, t); });
  c.run(until);
  return {c.db.posts("DEPTH_STALE"), c.db.posts("TICK_USED")};
}
// The value that was showing at a time, or -1 if nothing had been published.
static double at(const std::vector<CMOOSMsg>& v, double time) {
  double value = -1;
  for (const CMOOSMsg& m : v) if (m.GetTime() <= time + 1e-6) value = m.GetDouble();
  return value;
}
int main() {
  using namespace masc;
  Trace t = trial(4, {0.05, 0.1, 0.05, 0.3, 0.1}, 6, 11, 0, 15);
  double most = 0;
  for (const CMOOSMsg& m : t.used) {
    row(m.GetTime(), m.GetDouble(), 1);
    most = std::max(most, m.GetDouble());
  }
  std::cout << "Teaching version of MOOS on simulated time.\nNo depth is sent between 6 s and 11 s.\n";
  for (double s : {5.0, 9.0, 12.0}) std::cout << "  " << s << " s   DEPTH_STALE = " << at(t.stale, s) << '\n';
  std::cout << "The longest job takes 0.3 s. A tick is 0.25 s. Largest TICK_USED: " << most << '\n';
  say(t.used.empty() ? "TICK_USED was never published." : "The largest share of a tick is " + text(std::round(most * 100) / 100) + (most > 1 ? ", so some ticks run over." : ", so it says every job fits."));
  if (!submitting()) return 0;
  auto stale = [](const std::string& name, const Trace& t, double time, double want, const std::string& advice) {
    double got = at(t.stale, time);
    check(name, nearly(got, want), "DEPTH_STALE is " + text(got) + " at " + text(time) + " s, expected " + text(want), advice);
  };
  Trace gap = trial(4, {0.05}, 5, 9, 0, 14), slow = trial(4, {0.05}, 99, 99, 3, 12), none = trial(4, {0.05}, 0, 99, 0, 6);
  stale("Regular depth is fresh", gap, 4, 0, "Two depths a second are never 2 seconds old. Check the subtraction.");
  stale("Exactly 2 seconds old is still fresh", gap, 7, 0, "Stale means more than 2 seconds, so use >.");
  stale("A missing depth becomes stale", gap, 7.5, 1, "Publish 1 when the newest depth is more than 2 seconds old.");
  stale("Fresh again when depth returns", gap, 10, 0, "Work the age out again on every tick.");
  stale("Depth that arrives 3 seconds late is stale", slow, 9, 1, "Its own time is 3 seconds ago. Store GetTime, not the time it arrived.");
  stale("No depth at all becomes stale", none, 4, 1, "Test the age in Iterate, which runs even when there is no mail.");
  auto share = [](const std::string& name, int tick, double seconds, double want, const std::string& advice) {
    Trace t = trial(tick, {seconds}, 99, 99, 0, 3);
    expect(name, t.used.empty() ? -1 : t.used.back().GetDouble(), want, " of the tick", advice);
  };
  share("0.05 s at 4 ticks a second", 4, 0.05, 0.2, "A tick is 0.25 s. Divide the time used by that.");
  share("0.05 s at 10 ticks a second", 10, 0.05, 0.5, "Use GetAppFreq, so it follows the tick rate.");
  share("A job longer than the tick", 4, 0.3, 1.2, "Let the share go above 1. That is the warning.");
}
`,
    },
  },
  {
    id: 'masc-084',
    will: 'You’ll move a depth limit into the mission file and refuse a setting that makes no sense.',
    matters: 'This matters because a limit typed as 4O, with a letter O, can be read as 4, and the alarm would never stop.',
    minutes: '15–20',
    needs: ['b1', 'masc-023', 'l4'],
    success: 'The alarm follows the mission file, a missing setting keeps 40 m, and anything that is not a number above zero stops the program.',
    watch: 'What is added to the run command so the node gets its values from a YAML file?',
    after: 'ROS 2 keeps settings in a YAML file. MOOS keeps them in the mission file, in a block with the program’s name.',
    explain: [
      'If the limit is written in your code, changing it means building again, and the person at the dock cannot see it. In the mission file they can.',
      'Each program has its own block, `ProcessConfig = pDepthAlarm`, with its settings between curly braces. In OnStartUp, `m_MissionReader.GetConfigurationParam("MaxDepth", text)` copies the setting into text. It returns false if the line is not there, and leaves your variable alone.',
      'You can give it a double instead, but be careful. Real MOOS reads digits until something else appears, so 4O gives 4 and "25 m" gives 25. For "forty" it returns false, the same answer as for a missing line.',
      'So read the setting as text first. `MOOSIsNumeric(text)` tells you whether it could be a number. Then read it again into the double, and check the value is above zero.',
      'If it is no good, return false. CMOOSApp then stops the program, which is better than diving with the wrong limit.',
      'This page is a teaching version that copies those rules. The mission text here is given by the tests.',
    ],
    predict: {
      ask: 'The file says MaxDepth = 4O, with the letter O. Your code reads it into a double and does not check. What is the limit?',
      choices: [
        { text: '40 m', why: 'That is what the person meant. The program sees the digit 4 and then a letter.' },
        { text: '4 m', right: true, why: 'Yes. Reading stops at the letter, and nobody is told.' },
        { text: 'The program stops', why: 'Not by itself. It only stops if you check and return false.' },
      ],
    },
    steps: [
      'Press Run. The mission file says 25, and the alarm still uses 40.',
      'In OnStartUp, read MaxDepth into maxDepth. Use maxDepth in the test instead of 40.',
      'Read it as text first. If the line is missing, return true and keep 40. If it is not a number, return false. Return false too if the limit is not above zero.',
      'Submit. It is tested with good, missing and broken settings.',
    ],
    hints: [
      'Do it in order: missing, then not a number, then the value.',
      'Make `std::string text;`. An exclamation mark means not, so `if (!m_MissionReader.GetConfigurationParam("MaxDepth", text)) { return true; }` deals with the missing line.',
      'Then `if (!MOOSIsNumeric(text)) { return false; }`, `m_MissionReader.GetConfigurationParam("MaxDepth", maxDepth);` and `return maxDepth > 0;`',
    ],
    cause: { text: 'If a broken setting is accepted, it is being read as a number before anyone checks the text. For refusing bad input, go back to', lesson: 'masc-023' },
    gained: 'Nautilus’s depth limit can now change at the dock, and a typing mistake cannot slip through.',
    task: {
      kind: 'code',
      file: 'alarm.cpp',
      extra,
      starter: cc`// Publishes DEPTH_ALARM as 1 when Nautilus is deeper than its limit, or 0 when it is not.
class DepthAlarm : public CMOOSApp {
 public:
  // Runs once, when the program starts. Returning false stops the program.
  bool OnStartUp() override {
    return true;
  }

  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetDouble() > 40) {
        Notify("DEPTH_ALARM", 1.0);
      } else {
        Notify("DEPTH_ALARM", 0.0);
      }
    }
    return true;
  }

  double maxDepth = 40;   // metres, used when the mission file does not say
};
`,
      solution: cc`// Publishes DEPTH_ALARM as 1 when Nautilus is deeper than its limit, or 0 when it is not.
class DepthAlarm : public CMOOSApp {
 public:
  // Runs once, when the program starts. Returning false stops the program.
  bool OnStartUp() override {
    std::string text;
    if (!m_MissionReader.GetConfigurationParam("MaxDepth", text)) {
      return true;
    }
    if (!MOOSIsNumeric(text)) {
      return false;
    }
    m_MissionReader.GetConfigurationParam("MaxDepth", maxDepth);
    return maxDepth > 0;
  }

  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetDouble() > maxDepth) {
        Notify("DEPTH_ALARM", 1.0);
      } else {
        Notify("DEPTH_ALARM", 0.0);
      }
    }
    return true;
  }

  double maxDepth = 40;   // metres, used when the mission file does not say
};
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "alarm.cpp"

struct Result { bool runs; double alarm; };
// Starts the program with one setting line in its block, then sends one depth.
static Result trial(const std::string& line, double depth) {
  teaching::Community c("ServerPort = 9000\nProcessConfig = pOther\n{\n  MaxDepth = 7\n}\nProcessConfig = pDepthAlarm\n{\n  AppTick = 4\n  " + line + "\n}\n");
  CMOOSCommClient iDepth;
  iDepth.Run("localhost", 9000, "iDepth");
  DepthAlarm app;
  bool runs = c.launch(app, "pDepthAlarm");
  c.at(1, [&] { iDepth.Notify("NAV_DEPTH", depth); });
  c.run(2);
  auto out = c.db.posts("DEPTH_ALARM");
  return {runs, out.empty() ? -1 : out.back().GetDouble()};
}
static std::string tell(const Result& r) {
  if (!r.runs) return "the program stopped";
  return "running, DEPTH_ALARM = " + (r.alarm < 0 ? "never published" : masc::text(r.alarm));
}
int main() {
  using namespace masc;
  std::cout << "Teaching version of MOOS, not the real one.\n";
  for (std::string line : {"MaxDepth = 25", "", "MaxDepth = 4O", "MaxDepth = forty"}) std::cout << (line.empty() ? "(no MaxDepth)" : line) << ", at 30 m: " << tell(trial(line, 30)) << '\n';
  if (!submitting()) return 0;
  auto alarm = [](const std::string& name, const std::string& line, double depth, double want, const std::string& advice) {
    Result r = trial(line, depth);
    check(name, r.runs && nearly(r.alarm, want), tell(r) + ", expected " + text(want), advice);
  };
  alarm("A limit of 25 m sounds at 30 m", "MaxDepth = 25", 30, 1, "Read MaxDepth in OnStartUp, and use maxDepth in the test.");
  alarm("A limit of 25 m is quiet at 25 m", "MaxDepth = 25", 25, 0, "The alarm is for deeper than the limit, so use >.");
  alarm("A limit can have a fraction", "MaxDepth = 12.5", 12.75, 1, "Keep maxDepth a double.");
  alarm("A limit can be deeper than 40 m", "MaxDepth = 60", 50, 0, "Use the setting even when it is above the default.");
  alarm("No setting keeps 40 m, quiet at 39 m", "", 39, 0, "When the line is missing, return true and leave maxDepth alone.");
  alarm("No setting keeps 40 m, sounds at 41 m", "", 41, 1, "When the line is missing, return true and leave maxDepth alone.");
  auto stops = [](const std::string& name, const std::string& line, const std::string& advice) {
    Result r = trial(line, 30);
    check(name, !r.runs, tell(r), advice);
  };
  stops("A word is refused", "MaxDepth = forty", "Read the setting as text and return false if MOOSIsNumeric says no.");
  stops("A letter O in place of a zero is refused", "MaxDepth = 4O", "Check the whole text before you turn it into a number.");
  stops("A unit after the number is refused", "MaxDepth = 25 m", "Check the whole text before you turn it into a number.");
  stops("Zero is refused", "MaxDepth = 0", "Return false unless the limit is above zero.");
  stops("A negative limit is refused", "MaxDepth = -5", "Return false unless the limit is above zero.");
}
`,
    },
  },
  {
    id: 'masc-085',
    will: 'You’ll find the one program that has stopped publishing, using only the times on its messages.',
    matters: 'This matters because MOOSDB goes on showing the last value of a dead sensor as if nothing had happened.',
    minutes: '10–15',
    needs: ['masc-030', 'tester'],
    success: 'The stopped sensor is named, and a steady value or a slow sensor is left alone.',
    watch: 'When a robot feels slow, which two causes does measuring the rate tell apart?',
    after: 'The video measures how many messages a ROS 2 topic sends each second. You’ll measure how long ago the last one came, which also works after the messages have stopped.',
    explain: [
      'When a sensor program dies, its variable does not vanish. MOOSDB keeps the last value, and anyone who looks sees a sensible depth. Only the time gives it away.',
      'A value that does not change is not a clue. A vehicle holding 12.0 m should read 12.0 again and again.',
      'Each program has a normal time between messages, its period. The compass may send every 0.25 s and the battery monitor every 10 s. A battery reading 8 s old is healthy, and a heading 8 s old is not. So compare the age with that program’s own period.',
      'One late message is normal, because programs and networks are not perfectly regular. A common rule is to wait for three missed messages. For a period of 0.5 s, call it stopped when the age is more than 3 × 0.5 = 1.5 s.',
      'This page is a teaching version. Real MOOS-IvP has uProcessWatch, which watches the list of connected programs and publishes PROC_WATCH_SUMMARY. A program can be connected and still publish nothing, so message times are worth checking as well.',
    ],
    predict: {
      ask: 'The battery monitor publishes every 10 s. Its last message is 8 s old. Has it stopped?',
      choices: [
        { text: 'Yes, 8 s is a long time', why: 'It is long for a compass. This program is not due for another 2 s.' },
        { text: 'No, the next one is not due yet', right: true, why: 'Yes. Judge each program by its own period.' },
        { text: 'Yes, if the value has not changed', why: 'A battery can read the same for a long time. The value says nothing about the program.' },
      ],
    },
    steps: [
      'Press Run. iDepth stops at 20 s. Look at which program the starter blames, and why.',
      'Replace the test. Work out the age of each feed from now and its time.',
      'Return the source when the age is more than 3 of its own periods.',
      'Submit. Other sets of programs are checked, including one where nothing is wrong.',
    ],
    hints: [
      'The values are not needed at all.',
      'Age is now minus the time of the last message. Each feed knows its own period.',
      '`if (now - feeds[i].time > 3 * feeds[i].period) { return feeds[i].source; }`',
    ],
    cause: { text: 'If the slow sensor is blamed, the limit is a fixed number of seconds. For the age of a message, go back to', lesson: 'tester' },
    gained: 'Nautilus can now notice that a sensor has gone silent, even though its last value looks fine.',
    task: {
      kind: 'code',
      file: 'health.cpp',
      extra,
      plot: { x: 'Seconds', y: 'Age of NAV_DEPTH, s', lines: ['Age', 'Three periods'] },
      starter: cc`#include <string>
#include <vector>

// What is known about one variable.
struct Feed {
  std::string name;
  std::string source;   // the program that publishes it
  double value;         // the latest value
  double previous;      // the value before that
  double time;          // when the latest was published, in seconds
  double period;        // the usual time between messages, in seconds
};

// Returns the source that has stopped publishing, or "" if all are well. now is in seconds.
std::string stopped(std::vector<Feed> feeds, double now) {
  for (int i = 0; i < (int)feeds.size(); i++) {
    if (feeds[i].value == feeds[i].previous) {
      return feeds[i].source;
    }
  }
  return "";
}
`,
      solution: cc`#include <string>
#include <vector>

// What is known about one variable.
struct Feed {
  std::string name;
  std::string source;   // the program that publishes it
  double value;         // the latest value
  double previous;      // the value before that
  double time;          // when the latest was published, in seconds
  double period;        // the usual time between messages, in seconds
};

// Returns the source that has stopped publishing, or "" if all are well. now is in seconds.
std::string stopped(std::vector<Feed> feeds, double now) {
  for (int i = 0; i < (int)feeds.size(); i++) {
    double age = now - feeds[i].time;
    if (age > 3 * feeds[i].period) {
      return feeds[i].source;
    }
  }
  return "";
}
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "health.cpp"

static std::string tell(const std::string& s) { return s.empty() ? "nobody" : s; }
int main() {
  using namespace masc;
  // Three sensor programs. Nautilus holds its heading. iDepth stops after 20 s.
  teaching::Community c("Community = nautilus");
  CMOOSCommClient compass, depth, battery;
  compass.Run("localhost", 9000, "iCompass");
  depth.Run("localhost", 9000, "iDepth");
  battery.Run("localhost", 9000, "iBattery");
  for (int i = 1; i <= 120; ++i) c.at(i * 0.25, [&] { compass.Notify("NAV_HEADING", 90.0); });
  for (int i = 1; i <= 40; ++i) c.at(i * 0.5, [&] { depth.Notify("NAV_DEPTH", 12 + MOOSTime() / 50); });
  for (int i = 1; i <= 3; ++i) c.at(i * 10, [&, i] { battery.Notify("BATTERY", 90.0 - i); });
  auto feed = [&](const std::string& name, double period) {
    auto posts = c.db.posts(name);
    CMOOSMsg last = posts.back(), before = posts[posts.size() > 1 ? posts.size() - 2 : 0];
    return Feed{name, last.GetSource(), last.GetDouble(), before.GetDouble(), last.GetTime(), period};
  };
  std::vector<Feed> all;
  double blamed = -1;
  for (int i = 41; i <= 112; ++i) {
    double now = i * 0.25;
    c.run(now);
    all = {feed("NAV_HEADING", 0.25), feed("NAV_DEPTH", 0.5), feed("BATTERY", 10)};
    row(now, now - all[1].time, 1.5);
    if (blamed < 0 && stopped(all, now) == "iDepth") blamed = now;
  }
  std::cout << "Teaching version of MOOS, not the real one. The time is 28 s.\n";
  for (const Feed& f : all) std::cout << "  " << f.name << " = " << f.value << "  from " << f.source << ", " << 28 - f.time << " s old, usually every " << f.period << " s\n";
  std::cout << "You say " << tell(stopped(all, 28)) << " has stopped.\n";
  say(blamed < 0 ? "iDepth stops at 20 s and is never named." : "iDepth stops at 20 s. You name it at " + text(blamed) + " s.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<Feed>& feeds, double now, const std::string& want, const std::string& advice) {
    std::string got = stopped(feeds, now);
    check(name, got == want, "said " + tell(got) + ", expected " + tell(want), advice);
  };
  test("Finds iDepth in this run", all, 28, "iDepth", "Its last message is 8 s old and it usually sends every 0.5 s.");
  test("A steady value is healthy", {{"NAV_HEADING", "iCompass", 90, 90, 99.9, 0.25}, {"NAV_SPEED", "iSpeed", 0, 0, 99.5, 0.5}}, 100, "", "Both are fresh. Do not compare the values.");
  test("A changing value can still be old", {{"NAV_DEPTH", "iDepth", 12.4, 12.1, 90, 0.5}}, 100, "iDepth", "The last change was 10 s ago. Use the time.");
  test("A slow sensor is given time", {{"BATTERY", "iBattery", 80, 81, 92, 10}, {"NAV_X", "iGPS", 5, 4, 99, 1}}, 100, "", "8 s is less than one period for iBattery. Use its own period.");
  test("A slow sensor can stop too", {{"NAV_X", "iGPS", 5, 4, 199, 1}, {"BATTERY", "iBattery", 80, 81, 165, 10}}, 200, "iBattery", "35 s is more than three periods of 10 s.");
  test("Three periods exactly is not yet late", {{"NAV_DEPTH", "iDepth", 3, 2, 8.5, 0.5}}, 10, "", "Use >, so it is late only after three periods.");
  test("With no feeds, nobody has stopped", {}, 10, "", "The loop should not run at all.");
}
`,
    },
  },
  {
    id: 'masc-086',
    will: 'You’ll run your depth rate program in a community, then replay a sensor fault and catch it.',
    matters: 'This matters because programs that pass their own tests still have to fail safely together.',
    minutes: '20–30',
    needs: ['b4', 'l4', 'tester', 'masc-084'],
    success: 'All the programs connect, a healthy dive is trusted, and both a silent sensor and a false jump are caught.',
    watch: 'Watch the age of the last depth while the submarine is still diving. Which message gives away a false jump?',
    after: 'There is no clip from an external channel. The narrated dive follows the same timing as the C++ experiment.',
    explain: [
      'Here you put the module together. uSimDepth replays a recorded dive. pDepthRate is your own program from the earlier lesson. pDepthGuard is new, and publishes DEPTH_OK as 1 when the depth can be trusted and 0 when it cannot.',
      'The recording has two faults. In a dropout the sensor says nothing for a while, so the age of NAV_DEPTH grows. In a jump it reports one depth that cannot be true, and DEPTH_RATE gives it away. At 28 s, the reading goes from 9.75 m to 60 m in half a second. That gives 50.25 ÷ 0.5 = 100.5 m/s. The simulated vehicle never passes 3 m/s in either direction.',
      'pDepthGuard needs both tests, and DEPTH_RATE only exists if pDepthRate is launched.',
      'Notice what the guard does not do. It publishes a fact and leaves the decision to the helm. If it also posted DESIRED_DEPTH, two programs would be writing one command, and MOOSDB would keep whichever came last. Give every command one owner.',
      'This is a teaching version. uSimDepth belongs to this page. On a real install you would run `pAntler nautilus.moos` with a simulator such as uSimMarineV22, and record it with pLogger.',
    ],
    predict: {
      ask: 'You leave pDepthRate out of the mission file. Which fault does pDepthGuard miss?',
      choices: [
        { text: 'The dropout', why: 'That is found from the time on NAV_DEPTH, which comes from uSimDepth.' },
        { text: 'The jump', right: true, why: 'Yes. Without DEPTH_RATE, rate stays at 0 and every depth looks reasonable.' },
        { text: 'Both', why: 'The guard can still see NAV_DEPTH and its age.' },
      ],
    },
    steps: [
      'Press Run. See which programs connected, and that every depth is trusted, even during the faults.',
      'Add a Run line for pDepthRate.',
      'In Iterate, publish 1 only when the depth is no older than staleAfter and the rate is between −3 and 3. Otherwise publish 0.',
      'Submit. Other dives are replayed, and one test changes StaleAfter in your mission file.',
    ],
    hints: [
      'The age is the same as in the timing lesson, `MOOSTime() - lastTime`.',
      'You need three tests joined by &&: the age, the rate at most 3, and the rate at least −3.',
      '`if (MOOSTime() - lastTime <= staleAfter && rate <= 3 && rate >= -3) { Notify("DEPTH_OK", 1.0); } else { Notify("DEPTH_OK", 0.0); }`',
    ],
    cause: { text: 'If only the jump is missed, check that pDepthRate is launched and spelt correctly. For launching and checking programs, go back to', lesson: 'b4' },
    gained: 'Nautilus now has a community of programs that know when not to believe their own depth.',
    task: {
      kind: 'code',
      file: 'guard.cpp',
      extra,
      uses: ['l4'],
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Trusted depth, 0 when it is not', 'NAV_DEPTH'] },
      starter: cc`// The mission file. It should start uSimDepth, pDepthRate and pDepthGuard.
const char* mission = R"(
ServerHost = localhost
ServerPort = 9000
Community  = nautilus

ProcessConfig = ANTLER
{
  MSBetweenLaunches = 200
  Run = MOOSDB      @ NewConsole = false
  Run = uSimDepth   @ NewConsole = false
  Run = pDepthGuard @ NewConsole = false
}

ProcessConfig = pDepthGuard
{
  AppTick    = 4
  StaleAfter = 2
}
)";

// Publishes DEPTH_OK as 1 when the depth can be trusted, or 0 when it cannot.
class DepthGuard : public CMOOSApp {
 public:
  bool OnStartUp() override {
    m_MissionReader.GetConfigurationParam("StaleAfter", staleAfter);
    return true;
  }

  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    Register("DEPTH_RATE", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH") {
        lastTime = msg.GetTime();
      }
      if (msg.GetKey() == "DEPTH_RATE") {
        rate = msg.GetDouble();
      }
    }
    return true;
  }

  bool Iterate() override {
    Notify("DEPTH_OK", 1.0);
    return true;
  }

 private:
  double staleAfter = 2;     // seconds
  double lastTime = -1000;   // long ago, so nothing is trusted before the first depth
  double rate = 0;           // metres per second
};
`,
      solution: cc`// The mission file. It should start uSimDepth, pDepthRate and pDepthGuard.
const char* mission = R"(
ServerHost = localhost
ServerPort = 9000
Community  = nautilus

ProcessConfig = ANTLER
{
  MSBetweenLaunches = 200
  Run = MOOSDB      @ NewConsole = false
  Run = uSimDepth   @ NewConsole = false
  Run = pDepthRate  @ NewConsole = false
  Run = pDepthGuard @ NewConsole = false
}

ProcessConfig = pDepthGuard
{
  AppTick    = 4
  StaleAfter = 2
}
)";

// Publishes DEPTH_OK as 1 when the depth can be trusted, or 0 when it cannot.
class DepthGuard : public CMOOSApp {
 public:
  bool OnStartUp() override {
    m_MissionReader.GetConfigurationParam("StaleAfter", staleAfter);
    return true;
  }

  bool OnConnectToServer() override {
    Register("NAV_DEPTH", 0);
    Register("DEPTH_RATE", 0);
    return true;
  }

  bool OnNewMail(MOOSMSG_LIST& NewMail) override {
    for (CMOOSMsg& msg : NewMail) {
      if (msg.GetKey() == "NAV_DEPTH") {
        lastTime = msg.GetTime();
      }
      if (msg.GetKey() == "DEPTH_RATE") {
        rate = msg.GetDouble();
      }
    }
    return true;
  }

  bool Iterate() override {
    if (MOOSTime() - lastTime <= staleAfter && rate <= 3 && rate >= -3) {
      Notify("DEPTH_OK", 1.0);
    } else {
      Notify("DEPTH_OK", 0.0);
    }
    return true;
  }

 private:
  double staleAfter = 2;     // seconds
  double lastTime = -1000;   // long ago, so nothing is trusted before the first depth
  double rate = 0;           // metres per second
};
`,
      harness: cc`#include "check.hpp"
#include "moos_teaching.h"
#include "depth_rate.cpp"
#include "guard.cpp"

struct Dive { double first, quiet, back, jump, until; };
struct Trace {
  std::vector<std::string> names;
  std::vector<CMOOSMsg> depth, ok;
  // The value showing at a time, or -1 if there was none.
  static double at(const std::vector<CMOOSMsg>& v, double time) {
    double value = -1;
    for (const CMOOSMsg& m : v) if (m.GetTime() <= time + 1e-6) value = m.GetDouble();
    return value;
  }
  // True if DEPTH_OK was published and always had this value between two times.
  bool all(double from, double to, double value) const {
    int n = 0;
    for (const CMOOSMsg& m : ok)
      if (m.GetTime() >= from - 1e-6 && m.GetTime() <= to + 1e-6) {
        if (m.GetDouble() != value) return false;
        ++n;
      }
    return n > 0;
  }
};
// Starts what the mission file lists, then replays a dive at two depths a second. The dive is a simple teaching model.
static Trace replay(const std::string& text, const Dive& d) {
  teaching::Community c(text);
  CMOOSCommClient sim;
  DepthRate rate;
  DepthGuard guard;
  auto runs = teaching::antler(text);
  bool server = false;
  for (auto& r : runs) server = server || r.program == "MOOSDB";
  if (!server) return {};
  for (auto& r : runs) {
    if (r.program == "uSimDepth" && !sim.IsConnected()) sim.Run(c.db.host, c.db.port, r.name);
    if (r.program == "pDepthRate" && !c.db.has(r.name)) c.launch(rate, r.name);
    if (r.program == "pDepthGuard" && !c.db.has(r.name)) c.launch(guard, r.name);
  }
  for (double t = d.first; t <= d.until; t += 0.5)
    if (t <= d.quiet || t >= d.back) {
      double depth = t < 20 ? 0.6 * t : 12 - 0.3 * (t - 20);
      if (std::fabs(t - d.jump) < 0.1) depth = 60;
      c.at(t, [&sim, depth] { sim.Notify("NAV_DEPTH", depth); });
    }
  c.run(d.until);
  return {c.db.names(), c.db.posts("NAV_DEPTH"), c.db.posts("DEPTH_OK")};
}
int main() {
  using namespace masc;
  Trace t = replay(mission, {0.5, 12, 18, 28, 36});
  int caught = 0;
  for (int i = 2; i <= 144; ++i) {
    double s = i * 0.25, depth = Trace::at(t.depth, s), ok = Trace::at(t.ok, s);
    if (depth < 0) continue;
    row(s, ok == 1 ? depth : 0, depth);
    caught += ok == 0;
  }
  std::cout << "Teaching version of MOOS, not the real one.\nConnected:";
  for (const std::string& n : t.names) std::cout << ' ' << n;
  std::cout << "\nThe recording is silent from 12 s to 18 s, and jumps to 60 m at 28 s.\n";
  for (double s : {10.0, 16.0, 20.0, 28.5, 32.0}) std::cout << "  " << s << " s   NAV_DEPTH = " << Trace::at(t.depth, s) << "   DEPTH_OK = " << Trace::at(t.ok, s) << '\n';
  say(caught ? "The depth was not trusted for " + text(caught * 0.25) + " s of this dive." : "Every depth was trusted, even while the sensor was silent.");
  if (!submitting()) return 0;
  bool all = true;
  for (const char* n : {"uSimDepth", "pDepthRate", "pDepthGuard"}) all = all && std::count(t.names.begin(), t.names.end(), n) == 1;
  check("Every program connects", all, text(t.names.size()) + " programs connected", "Add a Run line for pDepthRate, spelt exactly, and keep the others.");
  auto test = [](const std::string& name, bool ok, const std::string& got, const std::string& advice) { check(name, ok, ok ? "as expected" : got, advice); };
  Trace good = replay(mission, {3, 99, 99, -9, 30});
  test("A healthy dive is trusted", good.all(3.5, 30, 1), "DEPTH_OK was not 1 all the way", "A depth every half second at 0.6 m/s is fine. Check the directions of your tests.");
  test("Nothing is trusted before the first depth", good.all(0.25, 2.75, 0), "DEPTH_OK was 1 with no depth yet", "Keep lastTime at −1000, and test the age on every tick.");
  Trace gap = replay(mission, {0.5, 7, 14, -9, 24});
  test("A dropout is caught", gap.all(9.5, 13.75, 0), "the last depth came at 7 s and was still trusted", "Publish 0 when the age is more than staleAfter.");
  test("A short wait is not a fault", gap.all(7, 8.75, 1), "trust was lost in under 2 s", "Use staleAfter as the limit, not a smaller number.");
  test("Trust returns with the sensor", gap.all(15.5, 24, 1), "DEPTH_OK stayed at 0 after the depth came back", "Decide again on every tick. Do not remember the fault.");
  Trace up = replay(mission, {0.5, 99, 99, 10, 20});
  bool seen = false;
  for (const CMOOSMsg& m : up.ok) seen = seen || (m.GetTime() > 10 && m.GetTime() <= 11 && m.GetDouble() == 0);
  test("A jump to 60 m is caught", seen, "the false depth at 10 s was trusted", "Use the rate from pDepthRate, and check that it is launched.");
  bool fall = false;
  for (const CMOOSMsg& m : up.ok) fall = fall || (m.GetTime() > 10.6 && m.GetTime() <= 11.3 && m.GetDouble() == 0);
  test("The fall back from 60 m is caught too", fall, "a rate of about −96 m/s was trusted", "A rate below −3 is as impossible as one above 3.");
  std::string other = mission;
  size_t at = other.find("StaleAfter");
  if (at != std::string::npos) other.replace(at, other.find('\n', at) - at, "StaleAfter = 5");
  Trace slow = replay(other, {0.5, 7, 11, -9, 20});
  test("StaleAfter comes from the mission file", at != std::string::npos && slow.all(7, 20, 1), "a 4 s gap was refused with StaleAfter = 5", "Compare the age with staleAfter, not with a number in your code.");
}
`,
    },
  },
]
