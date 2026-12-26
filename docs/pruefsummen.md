# Prüfsummen der Berechnung

SHA-256 über `src/regeln.ts` und `src/rechner.ts` der Originalversionen. Die Seite zeigt unten die ersten 12 Zeichen, beim Darüberfahren die ganze Summe.

| Version | SHA-256 |
| --- | --- |
| 0.4.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 0.4.1 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 0.5.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 0.6.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 0.7.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 0.8.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 1.0.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 1.0.1 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 1.1.0 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |
| 1.1.1 | `9979b2455d7775c62cec6c9cd44fe83c445a348a2ae03af87fd4b5b792390acd` |

## Nachrechnen

```bash
cat src/regeln.ts src/rechner.ts | shasum -a 256
```

## Was das leistet

- Gleicher Fingerabdruck: Regeln und Rechenkern sind dieselben wie im Original.
- Anderer Fingerabdruck: Etwas wurde geändert. Das kann richtig sein, etwa nach einer neuen Verordnung, muss aber geprüft werden.
- Die Anzeige auf der Seite schützt vor Versehen, nicht vor Absicht. Wer den Code ändert, kann auch die Anzeige ändern. Sicher ist nur, die Summe selbst am Quelltext nachzurechnen und hier zu vergleichen.
