<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Country profiles

*New in 0.4.0 (criteria version 1.2).* Dyson-Roost checks a project, or a school's server, against the national rules of the countries where it is used. Before 0.4.0 every project was checked against Luxembourg's; that is still the default.

## Saying where

- **A project** adds the countries to `roost.json`:

  ```json
  { "countries": ["LU", "FR", "DE", "GB", "GM"] }
  ```

  `"country": "GM"` works for one country. Unknown codes are ignored; with none left, Luxembourg is used.
- **A school's server** adds `"country": "GM"` to `/.well-known/dyson-roost.json` ([site-check.md](site-check.md)).

## What changes with the country

| Country | Code | Data protection authority the privacy notice should name | Legal notice | Languages expected |
|---|---|---|---|---|
| Luxembourg | `LU` | CNPD (Commission nationale pour la protection des données) – loi du 1er août 2018 | Required – loi du 14 août 2000 relative au commerce électronique | French and German (loi du 24 février 1984); Luxembourgish as a bonus |
| France | `FR` | CNIL – loi Informatique et Libertés | Required (*mentions légales*) – LCEN, loi n° 2004-575 | French (loi du 4 août 1994, “loi Toubon”) |
| Germany | `DE` | BfDI or the data protection authority of the *Land* – BDSG | Required (*Impressum*) – DDG § 5 | German |
| United Kingdom | `GB` | ICO (Information Commissioner's Office) – UK GDPR, Data Protection Act 2018 | Required (service provider's details) – Electronic Commerce (EC Directive) Regulations 2002, reg. 6 | English |
| The Gambia | `GM` | The authority set up by the Personal Data Protection and Privacy Act (the *Information Commission*); check that the Act is in force | Not required by a law we found; checked if given | English |
| Another country | `XX` | – (the general check for “right to complain to an authority” still applies) | Not required; checked if given | – |

Which checks use it:

- **Project – National law** (`nat`, replaces the area “Luxembourg law”): `legalNotice` (not relevant where no country of the project requires one), `natAuthority` (each country's authority named in the privacy notice; partly done if only some are, or if it names another authority), `langNational` (the languages of the countries, except English, which the README already covers), `langExtra` (Luxembourgish for Luxembourg).
- **Project – GDPR** (`authority`): accepts any of the authorities above, or general words about the right to complain.
- **School server – privacy notice** (`sitePrivacy`): the authority of the server's country counts as the fifth element. **Legal notice** (`siteLegal`): not relevant in The Gambia and `XX` unless the server gives a `legalUrl`; UK postcodes and P.O. boxes count as an address.

The other areas – security, upkeep, documentation, the EU rules on licences, vulnerability handling and accessibility – are the same for every country. For a project used only outside the EU they are good practice rather than law; the report says which countries were used.

## Not legal advice

These profiles say what Dyson-Roost looks for, not what a court would require. The facts are as of December 2026: the German *Impressum* moved from TMG § 5 to DDG § 5 in May 2024; The Gambia's Personal Data Protection and Privacy Act was assented to in 2025 and its start date was not confirmed. Corrections are welcome through an issue ("Result looks wrong").
