# Símbolo MedUp: "+" que é balão de conversa, com o ponto "online" no canto superior direito
def plus_bubble(R=11.5, f=7, tail=True):
    L, A1, A2, E = 18, 42, 78, 102   # limites
    p = [f"M{A1+R} {L}", f"H{A2-R}", f"A{R} {R} 0 0 1 {A2} {L+R}", f"V{A1-f}", f"A{f} {f} 0 0 0 {A2+f} {A1}",
         f"H{E-R}", f"A{R} {R} 0 0 1 {E} {A1+R}", f"V{A2-R}", f"A{R} {R} 0 0 1 {E-R} {A2}", f"H{A2+f}",
         f"A{f} {f} 0 0 0 {A2} {A2+f}", f"V{E-R}", f"A{R} {R} 0 0 1 {A2-R} {E}"]
    if tail:   # a base do braço de baixo segue reta até a ponta do balão e volta em curva até o braço esquerdo
        p += ["H41", "C35 102 29.5 102.8 24 103.6", "C21.6 104 20.6 101.6 22.2 100.2",
              "C27 95.8 31.2 88.6 32.6 78"]
    else:
        p += [f"H{A1+R}", f"A{R} {R} 0 0 1 {A1} {E-R}", f"V{A2+f}", f"A{f} {f} 0 0 0 {A1-f} {A2}"]
    p += [f"H{L+R}", f"A{R} {R} 0 0 1 {L} {A2-R}", f"V{A1+R}", f"A{R} {R} 0 0 1 {L+R} {A1}",
          f"H{A1-f}", f"A{f} {f} 0 0 0 {A1} {A1-f}", f"V{L+R}", f"A{R} {R} 0 0 1 {A1+R} {L}", "Z"]
    return " ".join(p)
DOT = (92, 28, 9.5)
