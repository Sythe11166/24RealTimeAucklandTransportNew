import json,datetime as D
def mock():
  now=D.datetime(2026,12,11,14,0);H=[];
  import math
  for n in range(6*24):
    t=D.datetime(2026,12,11)+D.timedelta(hours=n);H.append(t)
  hr=[t.hour for t in H]
  temp=[round(17+5*math.sin((h-9)/24*2*math.pi)+(0.6 if i>40 else 0),1) for i,h in enumerate(hr)]
  code=[(61 if 30<=i<=36 else 3 if 18<=i<30 else 2 if 6<=h<=18 else 1) for i,h in enumerate(hr)]
  pp=[(70 if 30<=i<=36 else 20 if 24<=i<30 else 5) for i,h in enumerate(hr)]
  return {"current":{"time":"2026-12-11T14:00","temperature_2m":21.4,"apparent_temperature":21.0,"relative_humidity_2m":62,"weather_code":2,"wind_speed_10m":18,"wind_direction_10m":225,"is_day":1},
   "hourly":{"time":[t.strftime('%Y-%m-%dT%H:%M') for t in H],"temperature_2m":temp,"relative_humidity_2m":[60+(i%7) for i in range(len(H))],"precipitation_probability":pp,"weather_code":code,
     "wind_speed_10m":[15+(i%5) for i in range(len(H))],"apparent_temperature":[x-0.5 for x in temp],"is_day":[1 if 6<=h<=20 else 0 for h in hr],"uv_index":[max(0,8*math.sin((h-6)/14*math.pi)) if 6<=h<=20 else 0 for h in hr],
     "pressure_msl":[1016-(i*0.05) for i in range(len(H))],"cloud_cover":[40 for _ in H]},
   "daily":{"time":[(D.date(2026,12,11)+D.timedelta(days=n)).isoformat() for n in range(6)],"sunrise":[f"2026-12-{11+n}T05:58" for n in range(6)],"weather_code":[2,61,3,1,80,2],
     "temperature_2m_max":[23,20,21,24,19,22],"temperature_2m_min":[15,14,14,16,13,15],"uv_index_max":[9,5,7,10,6,9],"precipitation_probability_max":[10,80,30,5,60,15],"wind_speed_10m_max":[22,30,25,15,35,20]},
   "minutely_15":{"time":[],"precipitation":[]}}
if __name__=='__main__':print(json.dumps(mock())[:200])
