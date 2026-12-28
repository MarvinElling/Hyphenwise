# Third-party notices

The [MIT license for Hyphenwise](LICENSE) covers the project's own code.
The German patterns, their source files and generated forms retain the following notice.
The [original file](spike/stufe-0/vendor/tex-hyphen/hyph-de-1996.tex) is distributed by
[tex-hyphen](https://github.com/hyphenation/tex-hyphen/blob/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex).
The data version is 2024-02-28.

## German hyphenation patterns (de-1996)

Copyright (c) 2013-2024
Stephan Hennig, Werner Lemberg, Günter Milde,
Sander van Geloven, Georg Pfeiffer, Gisbert W. Selke,
Tobias Wendorf, Keno Wehr

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the “Software”), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT.  IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

## American English hyphenation patterns (en-US)

[Source](https://github.com/hyphenation/tex-hyphen/blob/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex) · 2005-05-30

The source file and the patterns and exceptions in the generated package retain this notice.

Copyright (C) 1990, 2004, 2005 Gerard D.C. Kuiken

This file is part of the hyph-utf8 package.
See http://www.hyphenation.org/tex for more information.

Copying and distribution of this file, with or without modification,
are permitted in any medium without royalty provided the copyright
notice and this notice are preserved.

## British English hyphenation patterns (en-GB)

[Source](https://github.com/hyphenation/tex-hyphen/blob/6d38cfcb04af70a57607bd8f698938755f1b68b3/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-gb.tex) · 1.0a (2005-10-18)

The source file and the patterns and exceptions in the generated package retain this notice.

Copyright (C) 1992, 1996, 2005, 2016 Dominik Wujastyk, Graham Toal

This file is part of the hyph-utf8 package.
See http://www.hyphenation.org/tex for more information.

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the “Software”), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT.  IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

The original Oxford University Press word list is excluded. We redistribute the TeX patterns and their accompanying exceptions.

## Optional linguistic evaluation

The [language audit](spike/stufe-0/audit/language/README.md) uses local inputs under
separate terms. These include German Wiktionary contributors via Wiktextract and
Kaikki, Grady Ward's Moby Hyphenation List, SCOWL, igerman98 and LADEC by Gagné,
Spalding and Schmidtke. LADEC is licensed under CC BY-NC 4.0. Neither the add-on
nor the MIT source distribution contains the external word lists, their sampled
entries or the locally generated review documents.

## WordNet 3.0

Hyphenwise includes a modified selection of proper nouns and compound words
from [Princeton WordNet](https://wordnet.princeton.edu/license-and-commercial-use).
The component boundaries and the selection rules are Hyphenwise modifications.
The source is the data.noun file distributed with wordnet-base 3.0-37.

```
This software and database is being provided to you, the LICENSEE, by
Princeton University under the following license.  By obtaining, using
and/or copying this software and database, you agree that you have
read, understood, and will comply with these terms and conditions.:

Permission to use, copy, modify and distribute this software and
database and its documentation for any purpose and without fee or
royalty is hereby granted, provided that you agree to comply with
the following copyright notice and statements, including the disclaimer,
and that the same appear on ALL copies of the software, database and
documentation, including modifications that you make for internal
use or for distribution.

WordNet 3.0 Copyright 2006 by Princeton University.  All rights reserved.

THIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR
IMPLIED.  BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF MERCHANT-
ABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE
OF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION WILL NOT
INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR
OTHER RIGHTS.

The name of Princeton University or Princeton may not be used in
advertising or publicity pertaining to distribution of the software
and/or database.  Title to copyright in this software, database and
any associated documentation shall at all times remain with
Princeton University and LICENSEE agrees to preserve same.
```

## City and personal names

The selection of city names in src/names.js is adapted from [GeoNames](https://www.geonames.org/),
cities15000 and cities500 (DE, AT, CH, LI, LU, GB, IE, US, CA, AU, NZ), December 26, 2026. GeoNames data is licensed under
[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
Hyphenwise selects spellings from the city name and ASCII fields, local variants
with matching transliterations, and selected town components and endings.
It removes duplicates and combines them with other name sources. GeoNames provides
this information without warranties. The personal name selection uses
[Wikidata Names](https://names.toolforge.org/) by Sascha Brawer and Wikidata
contributors, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
The same CC0 data provides the optional family name review list in data/surnames.txt.
The build only uses name strings. No contact data or personal profiles are included.
