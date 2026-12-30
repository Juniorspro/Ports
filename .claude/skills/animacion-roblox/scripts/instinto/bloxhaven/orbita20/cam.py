import re,base64,struct
D='o16/nuevo/ReplicatedStorage__Movimiento__Ippo__Datos%d.luau'
s=''.join(re.search(r'["\[]=*\[?([A-Za-z0-9+/]{1000,})',open(D%i).read()).group(1) for i in range(1,6))
s=s[:len(s)//4*4]; B=base64.b64decode(s)
def cam(o,n,t):
    i=max(0,min(n-1,int(t*60))); v=struct.unpack_from('<8h',B,o+i*16); return [round(x/400,1) for x in v[:6]]+[round(v[6]/256)]
print('DESP'); 
for t in (.1,1.2,1.35,1.95,2.05,2.7,2.8,3.4,3.5,4.5,5.6,6.5,7.5,8.8,8.9,9.8,10,11,12,13,13.6,14.05,15,16,17,17.9,18,18.8): print(t,*cam(128448,1537,t))
print('ULTI')
for t in (.1,.4,.5,2,4,6.4,6.5,7.4,7.6,9.7,9.9,11,11.1,13,15.1,15.3,17,18.1,19,19.2,20.5,20.6,23,26.4,26.6,29.7,29.8,31,32.7,32.8,34,35.3): print(t,*cam(486832,2125,t))
