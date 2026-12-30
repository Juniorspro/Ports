import pickle,sys,os; from fx import FX,cuadro
D=pickle.load(open('fx.pkl','rb')) if os.path.exists('fx.pkl') else {}; L=sys.argv[1:] or [n for n in FX if n not in D] # sin nombres: calcula los que falten
for n in L: D[n]=[cuadro((n,k))[2] for k in range(FX[n][1])]; print(n,sum(len(F) for m in D[n] for V,F in m.values()),'tri',sum(len(m) for m in D[n]),'mallas')
pickle.dump(D,open('fx.pkl','wb'))
