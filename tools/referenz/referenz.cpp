// Erzeugt tests/referenz.txt: Ergebnisse des PIHKX-Kerns für Zufallsfälle.
// PIHKX wird dabei nur gelesen. Aufruf: siehe docs/anpassen.md
//
// E: 8 Eingaben (T1 Doku P+F T22 T23 WiSo MEP-Bereich MEP-Punkte), dann Ergebnisse
// F: 7 Eingaben (T1 Doku T22 T23 WiSo MEP-Bereich MEP-Punkte), dann Ergebnisfläche
#include "rechner.h"
#include <cstdio>
#include <cstdlib>
#include <random>
using namespace pihkx;

int main(int argc, char **argv)
{
    const int einzel = argc > 1 ? std::atoi(argv[1]) : 3000;
    const int flaechen = argc > 2 ? std::atoi(argv[2]) : 100;
    const Rechner r;
    std::mt19937 zufall(24122026);
    // die Hälfte über den ganzen Bereich, die Hälfte rund um die Bestehensgrenze
    auto punkte = [&](int n) { return n % 2 ? int(zufall() % 101) : 25 + int(zufall() % 45); };

    for (int n = 0; n < einzel; ++n) {
        Eingabe e;
        e.teil1 = punkte(n); e.doku = punkte(n); e.praesentation = punkte(n);
        e.schrift1 = punkte(n); e.schrift2 = punkte(n); e.wiso = punkte(n);
        e.mep = Mep(zufall() % 4);
        e.mepPunkte = int(zufall() % 101);
        const Ergebnis x = r.bewerte(e);
        std::printf("E %d %d %d %d %d %d %d %d", e.teil1, e.doku, e.praesentation, e.schrift1, e.schrift2, e.wiso, int(e.mep), e.mepPunkte);
        std::printf(" %d %d %d %d %d %d %d", x.werte.teil1, x.werte.projekt, x.werte.schrift1, x.werte.schrift2, x.werte.wiso, x.teil2, x.gesamt);
        std::printf(" %d %d %d %d", x.bestehen.gesamtAusreichend, x.bestehen.teil2Ausreichend, x.bestehen.dreiBereicheAusreichend, x.bestehen.keinUngenuegend);
        for (Mep m : AlleMep) std::printf(" %d", Rechner::bestandenAb(r.simuliereMep(e, m)));
        Eingabe ohne = e;
        ohne.mep = Mep::Keine;
        std::printf(" %d\n", Rechner::bestandenAb(r.simulierePraesentation(ohne)));
    }
    for (int n = 0; n < flaechen; ++n) {
        Eingabe e;
        e.teil1 = punkte(2 * n); e.doku = punkte(2 * n); e.schrift1 = punkte(2 * n);
        e.schrift2 = punkte(2 * n); e.wiso = punkte(2 * n);
        const Mep m = Mep(1 + zufall() % 3);
        const int mep = int(zufall() % 101);
        const Flaeche f = r.flaeche(e, m);
        // Prüfsumme über alle 101 × 101 Zonen
        long summe = 0;
        for (int p = 0; p < Flaeche::N; ++p)
            for (int q = 0; q < Flaeche::N; ++q) {
                const Zone z = f.bei(p, q).zone;
                const int k = z == Zone::OhneMep ? 0 : z == Zone::MitMep ? 1 : z == Zone::MepReichtNicht ? 2 : 3;
                summe = (summe * 31 + k) % 1000003;
            }
        int ab = -1;   // nötige Präsentation bei vorgegebener MEP
        for (int p = 0; p <= 100 && ab < 0; ++p) {
            Eingabe x = e;
            x.praesentation = p; x.mep = m; x.mepPunkte = mep;
            if (r.bewerte(x).bestehen.bestanden()) ab = p;
        }
        std::printf("F %d %d %d %d %d %d %d %d %ld %d", e.teil1, e.doku, e.schrift1, e.schrift2, e.wiso, int(m), mep, f.ohneMepAb, summe, ab);
        for (int p = 0; p < Flaeche::N; ++p) std::printf(" %d", f.mepAb[p]);
        std::printf("\n");
    }
}
