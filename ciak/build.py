# Unisce il gioco (app.html), l'archivio (films.json) e la data dell'ultimo aggiornamento in index.html.
import json
films = open("films.json").read()
upd = json.load(open("aggiornamento.json"))["aggiornato"]
html = open("app.html").read().replace("/*FILMS*/[]", films).replace("/*UPDATED*/", upd)
open("index.html", "w").write(html)
print("index.html", round(len(html) / 1024), "KB · aggiornato al", upd)
