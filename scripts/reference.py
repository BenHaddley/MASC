"""Generate numerical oracles from the checked-out, unmodified PVS dynamics."""
import json
import math as m
from pathlib import Path
import subprocess
import sys
import types
import numpy as np

root = Path(sys.argv[1]).resolve()
rev = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
assert rev == "85a47da8d861f715e217d1803539b8eb7fcfe5b6"
subprocess.run(["git", "-C", str(root), "diff", "--quiet", "HEAD", "--", "src"], check=True)
# Avoid importing optional plotting packages via the umbrella __init__ files.
for part in ("", ".lib", ".vehicles"):
    name = "python_vehicle_simulator"+part
    module = types.ModuleType(name)
    module.__path__ = [str(root/"src"/name.replace(".", "/"))]
    sys.modules[name] = module
from python_vehicle_simulator.vehicles.remus100 import remus100
from python_vehicle_simulator.lib.gnc import attitudeEuler, Hmtrx


def nautilus(v):
    # Change parameters only. Keep the upstream force and integration routines.
    v.L, v.diam, mass = 2., .3, 120.
    v.S = .7 * v.L * v.diam
    a, b = v.L/2, v.diam/2
    v.CD_0 = .46*m.pi*b**2/v.S
    v.r_bg[2] = .025
    v.W, v.B = mass*9.81, (mass+.18)*9.81
    v.A_r = v.A_s = .022
    v.x_r = v.x_s = -a
    v.deltaMax_r, v.deltaMax_s = np.deg2rad([30,25])
    v.nMax, v.T_delta, v.T_n = 1900., .18, .4
    ix, iy = .4*mass*b**2, mass*(a*a+b*b)/5
    H = Hmtrx(v.r_bg)
    v.MRB = H.T @ np.diag([mass]*3 + [ix, iy, iy]) @ H
    e = m.sqrt(1-b*b/(a*a))
    alpha = 2*(1-e**2)/e**3*(m.atanh(e)-e)
    beta = 1/e**2-(1-e**2)/e**3*m.atanh(e)
    k = e**4*(beta-alpha)/((2-e**2)*(2*e**2-(2-e**2)*(beta-alpha)))
    v.MA = np.diag([mass*alpha/(2-alpha)] + [mass*beta/(2-beta)]*2 + [.3*ix, k*iy, k*iy])
    v.M = v.MRB + v.MA
    v.Minv = np.linalg.inv(v.M)
    v.w_roll, v.w_pitch = np.sqrt(v.W*v.r_bg[2]/v.M.diagonal()[3:5])


def run(model, case, seconds):
    v = remus100()
    if model == 'Nautilus':
        nautilus(v)
    if case == 'current':
        v.V_c, v.beta_c = .22, m.radians(110)
    eta = np.array([0., 0., 20., 0., 0., 0.])
    nu, act = v.nu, v.u_actual
    rows = []
    for i in range(seconds*100):
        if i%5 == 0:
            command = [0., 0., 1100.]
            if case == 'coast' and i >= 2000:
                command[2] = 0.
            if case == 'circle' and i >= 1000:
                command[0] = m.radians(8)
            if case == 'current' and 500 <= i < 2000:
                command[:2] = np.deg2rad([-6, 4])
            if case == 'feedback':
                command[0] = np.clip(.65*(m.pi/2-eta[5])-.4*nu[5], -.25, .25)
                command[1] = np.clip(.08*(22-eta[2])+.8*eta[4]+.3*nu[4], -.25, .25)
        prev = nu.copy()
        pose = eta.copy()
        nu, act = v.dynamics(eta, nu, act, command, .01)
        eta = attitudeEuler(eta, nu, .01)
        if i%100 == 99:
            rows.append([round(float(x), 12) for x in [*eta, *nu, *act, *command, *(nu-prev)*100, *(eta-pose)*100]])
        if case == 'coast' and i>=2000:
            if i == 2000:
                start = pose.copy()
            if nu[0] <= .1:
                stop = float(np.linalg.norm(eta[:2]-start[:2]))
                break
    result = dict(model=model, case=case, rows=rows, steps=i+1)
    if case == 'coast':
        result['stop'] = stop
    if case == 'circle':
        result['radius'] = float(np.linalg.norm(eta[:2]-pose[:2])/abs(eta[5]-pose[5]))
    print(model, case, i+1, eta.round(4), result.get('stop', result.get('radius', '')))
    return result


runs = [run(model, case, seconds) for model in ['REMUS', 'Nautilus']
        for case, seconds in [('coast', 180), ('circle', 55), ('current', 35), ('feedback', 70)]]
Path('public/reference/remus.json').write_text(json.dumps(dict(rev=rev, runs=runs), separators=(',', ':'))+'\n')
