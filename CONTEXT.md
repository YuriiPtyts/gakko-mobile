# PJATK student services

Student access to PJATK academic information and university services through GAKKO.

## Language

**GAKKO**:
PJATK’s student portal for academic information, teaching resources, and university administration.
_Avoid_: Expo, Expo Go

**PJATK account**:
A university-issued identity used to sign into GAKKO and other PJATK services. It is separate from an Expo development account.
_Avoid_: Expo account

**Plan na dziś**:
The current-day class schedule displayed on the GAKKO dashboard. The native weekly calendar instead reads GAKKO's own **My classes / Attendance → Calendar** JSON GET operation, using the same university session.

**Najnowsze oceny / Latest marks**:
The independent marks panel returned by `/dashboard`, not a subset of deanery grade history. A confirmed empty panel means no dashboard marks are available.

**Historia ocen**:
The assessment records listed in GAKKO’s deanery grade history, including course, grade, assessment type, lecturer, date and semester. These records are distinct from scores inside individual EDUx courses.
