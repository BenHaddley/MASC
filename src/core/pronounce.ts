export function pronounce(t: string) {
  return t
    .replace(/MOOS-IvP/gi, 'moose I V P')
    .replace(/MOOSDB/gi, 'moose D B')
    .replace(/MOOS/gi, 'moose')
    .replace(/\bIvP\b/g, 'I V P')
    .replace(/\b(AUV|USV|ROV|UUV|GPS|CTD|UDP|PID|RMS|GUI|UTC|DCCL|ROC|IP|JSON|CLI|CMake)\b/g, (m) =>
      m === 'CMake' ? 'C Make' : m.split('').join(' '),
    )
    .replace(/C\+\+/g, 'C plus plus')
    .replace(/°C/g, ' degrees Celsius')
    .replace(/°/g, ' degrees')
    .replace(/\bm\/s\b/g, 'metres per second')
    .replace(/(\d) m\b/g, '$1 metres')
    .replace(/(\d) s\b/g, '$1 seconds')
    .replace(/uXMS/g, 'you X M S')
    .replace(/pXRelay/g, 'P X relay')
    .replace(/uPokeDB/g, 'you poke D B')
    .replace(/pAntler/g, 'P antler')
    .replace(/\bHz\b/g, 'hertz')
    .replace(/\.bhv\b/g, ' behaviour file')
    .replace(/\.moos\b/g, ' moose file')
}
