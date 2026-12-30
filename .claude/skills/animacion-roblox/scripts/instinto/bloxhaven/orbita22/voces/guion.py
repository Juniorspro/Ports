import re
P='/tmp/claude-0/s/948791003206/scratchpad/o21/'
IDI=('es','en','pt')
q=r'"((?:[^"\\]|\\.)*)"'
s=open(P+'escenas_p.luau').read(); s=s[s.index('local DIA = {'):]; s=s[:s.index('\n}')]
DIA=[(float(a),float(b),int(w),t1,t2,t3) for a,b,w,t1,t2,t3 in re.findall(r'\{ ([\d.]+), ([\d.]+), (\d), '+q+', '+q+', '+q,s)]
c=open(P+'caballo.luau').read(); c=c[c.index('M.DICE = {'):]; c=c[:c.index('\n}')]
DICE=re.findall(r'\{ '+q+', '+q+', '+q,c)
CHARLA=[
("¿Sabes qué día es hoy, Canela? Yo tampoco. Por eso nos llevamos bien.",
 "You know what day it is, Canela? Me neither. That's why we get along.",
 "Sabe que dia é hoje, Canela? Eu também não. Por isso a gente se entende."),
("Elías me enseñó a tirar con botellas viejas, detrás del molino. La primera semana no rompí ni una.",
 "Elias taught me to shoot with old bottles, out behind the mill. First week, I didn't break a single one.",
 "O Elias me ensinou a atirar com garrafas velhas, atrás do moinho. Na primeira semana não quebrei nenhuma."),
("Él no se enojaba. Las acomodaba otra vez y me decía: las botellas no tienen apuro, muchacho.",
 "He never got mad. He'd line them up again and tell me: bottles aren't in a hurry, kid.",
 "Ele não ficava bravo. Arrumava tudo de novo e me dizia: garrafa não tem pressa, garoto."),
("Al mes rompí seis seguidas. Corrí a contarle, todo orgulloso. ¿Y sabes qué me contestó? Ahora barre el vidrio.",
 "A month later I broke six in a row. Ran to tell him, proud as can be. Know what he answered? Now sweep up the glass.",
 "Um mês depois quebrei seis seguidas. Corri para contar, todo orgulhoso. E sabe o que ele respondeu? Agora varre o vidro."),
("Barrí hasta que se hizo de noche.",
 "I swept until it got dark.",
 "Varri até anoitecer."),
("Tardé años en entenderlo. Hacer ruido lo hace cualquiera. Lo difícil es quedarse a limpiar después.",
 "Took me years to understand. Anybody can make noise. The hard part is staying to clean up after.",
 "Levei anos para entender. Barulho qualquer um faz. Difícil é ficar para limpar depois."),
("Y esta ciudad, Canela, tiene mucho vidrio en el suelo.",
 "And this city, Canela, has a lot of glass on the ground.",
 "E esta cidade, Canela, tem muito vidro no chão."),
("Así que vamos despacio. Tenemos una escoba, una montura, y toda la tarde.",
 "So let's take it slow. We've got a broom, a saddle, and the whole evening.",
 "Então vamos devagar. Temos uma vassoura, uma sela, e a tarde inteira."),
]
