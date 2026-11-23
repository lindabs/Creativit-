# Unisce il gioco (app.html) e l'archivio (films.json) in index.html.
import json
films = open("films.json").read()
html = open("app.html").read().replace("/*FILMS*/[]", films)
open("index.html", "w").write(html)
print("index.html", round(len(html) / 1024), "KB")
