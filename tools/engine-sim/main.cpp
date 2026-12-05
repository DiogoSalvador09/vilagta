// esrender: headless engine-sim renderer. Holds the engine at fixed RPMs on the dyno and writes one WAV per
// (rpm, throttle) pair, so a game can crossfade steady loops by RPM.
// Usage: esrender <main.mr> <outDir> <seconds> <throttle[,throttle..]> <rpm> [rpm..]
#include "../engine-sim-cli/engine-sim-bridge/engine-sim/scripting/include/compiler.h"
#include "../engine-sim-cli/engine-sim-bridge/engine-sim/include/simulator.h"
#include "../engine-sim-cli/engine-sim-bridge/engine-sim/include/engine.h"
#include "../engine-sim-cli/engine-sim-bridge/engine-sim/include/units.h"

#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <string>
#include <vector>
#include <sstream>

static bool readWav16(const std::string &path, std::vector<int16_t> &out) {
    std::ifstream f(path, std::ios::binary);
    if (!f) return false;
    std::vector<char> d((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
    if (d.size() < 44 || std::memcmp(d.data(), "RIFF", 4) || std::memcmp(d.data() + 8, "WAVE", 4)) return false;
    size_t p = 12; int ch = 1, bits = 16;
    while (p + 8 <= d.size()) {
        uint32_t sz; std::memcpy(&sz, d.data() + p + 4, 4);
        if (!std::memcmp(d.data() + p, "fmt ", 4)) { int16_t c, b; std::memcpy(&c, d.data() + p + 10, 2); std::memcpy(&b, d.data() + p + 22, 2); ch = c; bits = b; }
        else if (!std::memcmp(d.data() + p, "data", 4)) {
            if (bits != 16) return false;
            size_t n = std::min<size_t>(sz, d.size() - p - 8) / 2 / ch;
            out.resize(n);
            for (size_t i = 0; i < n; ++i) std::memcpy(&out[i], d.data() + p + 8 + i * 2 * ch, 2);
            return true;
        }
        p += 8 + sz + (sz & 1);
    }
    return false;
}

static void writeWav16(const std::string &path, const std::vector<int16_t> &s, int sr) {
    std::ofstream f(path, std::ios::binary);
    uint32_t dataSz = (uint32_t)s.size() * 2, riff = 36 + dataSz, fmtSz = 16, rate = sr, byteRate = sr * 2;
    uint16_t pcm = 1, ch = 1, align = 2, bits = 16;
    f.write("RIFF", 4); f.write((char *)&riff, 4); f.write("WAVE", 4);
    f.write("fmt ", 4); f.write((char *)&fmtSz, 4); f.write((char *)&pcm, 2); f.write((char *)&ch, 2);
    f.write((char *)&rate, 4); f.write((char *)&byteRate, 4); f.write((char *)&align, 2); f.write((char *)&bits, 2);
    f.write("data", 4); f.write((char *)&dataSz, 4); f.write((const char *)s.data(), dataSz);
}

static std::vector<double> splitD(const std::string &s) { std::vector<double> v; std::stringstream ss(s); std::string t; while (std::getline(ss, t, ',')) v.push_back(std::stod(t)); return v; }

int main(int argc, char **argv) {
    if (argc < 6) { std::fprintf(stderr, "usage: esrender <main.mr> <outDir> <seconds> <thr,..> <rpm..>\n"); return 1; }
    const std::string script = argv[1], outDir = argv[2];
    const double seconds = std::stod(argv[3]);
    const std::vector<double> thr = splitD(argv[4]);
    std::vector<double> rpms; for (int i = 5; i < argc; ++i) rpms.push_back(std::stod(argv[i]));

    es_script::Compiler compiler;
    compiler.initialize();
    if (!compiler.compile(script.c_str())) { std::fprintf(stderr, "compile failed\n"); return 2; }
    es_script::Compiler::Output out = compiler.execute();
    Engine *engine = out.engine; Vehicle *vehicle = out.vehicle; Transmission *transmission = out.transmission;
    if (!engine || !vehicle || !transmission) { std::fprintf(stderr, "script gave no engine/vehicle/transmission\n"); return 3; }

    engine->calculateDisplacement();
    Simulator *sim = engine->createSimulator(vehicle, transmission);
    sim->setSimulationFrequency(engine->getSimulationFrequency());
    Synthesizer::AudioParameters ap = sim->synthesizer().getAudioParameters();
    ap.inputSampleNoise = (float)engine->getInitialJitter();
    ap.airNoise = (float)engine->getInitialNoise();
    ap.dF_F_mix = (float)engine->getInitialHighFrequencyGain();
    if (const char *lv = std::getenv("ESR_LEVEL")) ap.levelerTarget = (float)std::atof(lv);   // output leveler target (default 30000 clips)
    if (const char *mg = std::getenv("ESR_MAXGAIN")) ap.levelerMaxGain = (float)std::atof(mg);
    sim->synthesizer().setAudioParameters(ap);
    const std::string root = script.substr(0, script.find_last_of("/\\") + 1);
    for (int i = 0; i < engine->getExhaustSystemCount(); ++i) {
        ImpulseResponse *ir = engine->getExhaustSystem(i)->getImpulseResponse();
        if (!ir) continue;
        std::string fn = ir->getFilename(); std::vector<int16_t> w;
        const std::string cands[] = { fn, root + fn, "es/sound-library/" + fn, "assets/" + fn };
        bool ok = false; for (const auto &c : cands) if (readWav16(c, w)) { ok = true; break; }
        if (!ok) { std::fprintf(stderr, "impulse response not found: %s\n", fn.c_str()); return 4; }
        sim->synthesizer().initializeImpulseResponse(w.data(), (unsigned)w.size(), (float)ir->getVolume(), i);
    }
    std::fprintf(stderr, "engine: %s, sim %d Hz, %d exhausts\n", engine->getName().c_str(), (int)engine->getSimulationFrequency(), engine->getExhaustSystemCount());

    engine->getIgnitionModule()->m_enabled = true;
    transmission->changeGear(-1);   // neutral: the dyno holds the crank
    sim->m_dyno.m_enabled = true; sim->m_dyno.m_hold = true;

    const double FR = 1.0 / 120.0;
    std::vector<int16_t> buf(44100), chunk(4096);
    auto run = [&](double secs, std::vector<int16_t> *rec) {
        const int frames = (int)(secs / FR + 0.5);
        for (int k = 0; k < frames; ++k) {
            sim->startFrame(FR);
            while (sim->simulateStep()) {}
            sim->endFrame();
            sim->synthesizer().renderAudioOnDemand();
            int n;
            while ((n = sim->readAudioOutput((int)chunk.size(), chunk.data())) > 0) {
                if (rec) rec->insert(rec->end(), chunk.begin(), chunk.begin() + n);
            }
        }
    };
    for (double t : thr) for (double rpm : rpms) {
        sim->m_dyno.m_rotationSpeed = units::rpm(rpm);
        engine->setSpeedControl(t);
        run(1.5, nullptr);   // settle at the new speed / throttle
        std::vector<int16_t> rec;
        run(seconds, &rec);
        char name[256]; std::snprintf(name, sizeof name, "%s/%s_%05d.wav", outDir.c_str(), t >= 0.5 ? "on" : "off", (int)rpm);
        writeWav16(name, rec, 44100);
        std::fprintf(stderr, "%s: %zu samples, measured %.0f rpm\n", name, rec.size(), engine->getRpm());
    }
    compiler.destroy();
    return 0;
}
