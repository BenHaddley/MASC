"""Recover wavelength and period using the handout's rotated decaying front."""
from math import sin,cos,atan,pi,exp,radians,sqrt
from random import Random

def field(x,y,t,wave,period,offset=90,angle=5,amplitude=22,
          decay=500,width=20,north=12,south=20):
    r=radians(angle)
    u=x*cos(r)+(y-offset)*sin(r)
    v=(y-offset)*cos(r)-x*sin(r)
    centre=amplitude*exp(-u/decay)*sin(2*pi*(u/wave-t/period))
    return (north+south)/2+(north-south)/pi*atan((v-centre)/width)

truth=(170,300)
def line(heading,t0):
    a=radians(heading)
    return [(190+s*sin(a),110+s*cos(a),t0+(s+90)/2) for s in range(-90,91,6)]

def observe(track):
    rng=Random(21)
    return [(p,field(*p,*truth)+rng.gauss(0,.08)) for p in track]
def loss(rows,point):
    return sqrt(sum((field(*p,*point)-value)**2 for p,value in rows)/len(rows))

def fit(rows,cooling,free,online=False):
    rng=Random(15)
    point=(130,230 if free else truth[1])
    temp=1.
    for i in range(600):
        training=rows[:max(3,int(len(rows)*(i+1)/600))] if online else rows
        trial=(min(250,max(100,point[0]+rng.gauss(0,5))),
               min(500,max(150,point[1]+rng.gauss(0,14))) if free else truth[1])
        delta=loss(training,trial)-loss(training,point)
        if delta<0 or rng.random()<exp(-delta/temp):
            point=trial
        temp*=cooling
    return point
if __name__=='__main__':
    print("truth",truth)
    test=observe(line(90,180))
    for angle in (0,270,225):
        data=observe(line(angle,0))
        for cooling in (.94,.99):
            for free,online in [(False,False),(True,False),(True,True)]:
                p=fit(data,cooling,free,online)
                print(angle,cooling,"free period",free,"online",online,
                      "estimate",tuple(round(x,2) for x in p),
                      "training",round(loss(data,p),3),"held out",round(loss(test,p),3))
