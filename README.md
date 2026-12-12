# Besedni Mozaik — Slovenska križanka s črkami (PWA)

Interaktivna slovenska besedna križanka brez namigov, kjer manjkajoče črke povlečete ali tapnete na prava mesta v mreži. Poganja jo slovar več kot **12.000 slovenskih samostalnikov**, razvrščenih po pogostosti uporabe (od najlažjih do najtežjih).

### ✨ Funkcije
* **Barvna povratna informacija v realnem času:** Pravilno sestavljene besede se obarvajo **smaragdno zeleno** in zaklenejo, napačne pa **rdeče**.
* **Izbira začetne stopnje (1–20):** Prilagodljiva velikost mreže (`8×8` do `10×10`) in pogostost besed (`Lahko`, `Srednje`, `Težko`).
* **Sistem točk in namigov:** Z reševanjem plošč zbirate točke (`Točke`), ki jih lahko porabite za `Namig (-15 t.)`.
* **100 % brez povezave (PWA):** Namestljiva aplikacija za Android/namizje s predpomnjenjem preko Service Workerja.

### 🚀 Igraj in namesti
1. Odpri **[https://robertzagar.github.io/besedni-mozaik/](https://robertzagar.github.io/besedni-mozaik/)** v brskalniku Chrome na telefonu.
2. Tapni **Namesti** (ali meni Chrome → **Namesti aplikacijo**) za igranje brez internetne povezave.

---

## 🤖 Built with a 100% Local Multi-Agent AI Pipeline

Scaffolded and verified using a self-hosted local AI software engineering pipeline running on Debian Linux (`n8n` + `Ollama` with `qwen3:14b`, `devstral-small-2:24b`, and `qwen2.5-coder:14b`).
