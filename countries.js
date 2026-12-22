// Every country, for the lists where details are typed in and for matching them to forms.
// Each line: 2-letter code, 3-letter code, phone code, the digits dialled first inside that
// country (- for none), then its name and the other names that forms use.
const COUNTRIES = `
AF AFG 93 0 Afghanistan
AX ALA 358 0 Åland Islands
AL ALB 355 0 Albania
DZ DZA 213 0 Algeria
AS ASM 1 - American Samoa
AD AND 376 - Andorra
AO AGO 244 - Angola
AI AIA 1 - Anguilla
AQ ATA - - Antarctica
AG ATG 1 - Antigua and Barbuda
AR ARG 54 0 Argentina
AM ARM 374 0 Armenia
AW ABW 297 - Aruba
AU AUS 61 0 Australia
AT AUT 43 0 Austria
AZ AZE 994 0 Azerbaijan
BS BHS 1 - Bahamas|The Bahamas
BH BHR 973 - Bahrain
BD BGD 880 0 Bangladesh
BB BRB 1 - Barbados
BY BLR 375 8 Belarus
BE BEL 32 0 Belgium
BZ BLZ 501 - Belize
BJ BEN 229 - Benin
BM BMU 1 - Bermuda
BT BTN 975 - Bhutan
BO BOL 591 0 Bolivia|Bolivia, Plurinational State of
BA BIH 387 0 Bosnia and Herzegovina
BW BWA 267 - Botswana
BV BVT - - Bouvet Island
BR BRA 55 0 Brazil
IO IOT 246 - British Indian Ocean Territory
VG VGB 1 - British Virgin Islands|Virgin Islands, British
BN BRN 673 - Brunei|Brunei Darussalam
BG BGR 359 0 Bulgaria
BF BFA 226 - Burkina Faso
BI BDI 257 - Burundi
KH KHM 855 0 Cambodia
CM CMR 237 - Cameroon
CA CAN 1 - Canada
CV CPV 238 - Cape Verde|Cabo Verde
BQ BES 599 - Caribbean Netherlands|Bonaire, Sint Eustatius and Saba
KY CYM 1 - Cayman Islands
CF CAF 236 - Central African Republic
TD TCD 235 - Chad
CL CHL 56 - Chile
CN CHN 86 0 China|People's Republic of China
CX CXR 61 0 Christmas Island
CC CCK 61 0 Cocos (Keeling) Islands
CO COL 57 0 Colombia
KM COM 269 - Comoros
CK COK 682 - Cook Islands
CR CRI 506 - Costa Rica
CI CIV 225 - Côte d'Ivoire|Ivory Coast
HR HRV 385 0 Croatia
CU CUB 53 0 Cuba
CW CUW 599 - Curaçao
CY CYP 357 - Cyprus
CZ CZE 420 - Czechia|Czech Republic
DK DNK 45 - Denmark
DJ DJI 253 - Djibouti
DM DMA 1 - Dominica
DO DOM 1 - Dominican Republic
CD COD 243 0 DR Congo|Democratic Republic of the Congo|Congo (DRC)|Congo - Kinshasa|Congo, Democratic Republic of the|Congo, The Democratic Republic of the
EC ECU 593 0 Ecuador
EG EGY 20 0 Egypt
SV SLV 503 - El Salvador
GQ GNQ 240 - Equatorial Guinea
ER ERI 291 0 Eritrea
EE EST 372 - Estonia
SZ SWZ 268 - Eswatini|Swaziland
ET ETH 251 0 Ethiopia
FK FLK 500 - Falkland Islands|Falkland Islands (Malvinas)
FO FRO 298 - Faroe Islands
FJ FJI 679 - Fiji
FI FIN 358 0 Finland
FR FRA 33 0 France
GF GUF 594 0 French Guiana
PF PYF 689 - French Polynesia
TF ATF - - French Southern Territories
GA GAB 241 - Gabon
GM GMB 220 - Gambia|The Gambia
GE GEO 995 0 Georgia
DE DEU 49 0 Germany
GH GHA 233 0 Ghana
GI GIB 350 - Gibraltar
GR GRC 30 - Greece
GL GRL 299 - Greenland
GD GRD 1 - Grenada
GP GLP 590 0 Guadeloupe
GU GUM 1 - Guam
GT GTM 502 - Guatemala
GG GGY 44 0 Guernsey
GN GIN 224 - Guinea
GW GNB 245 - Guinea-Bissau
GY GUY 592 - Guyana
HT HTI 509 - Haiti
HM HMD - - Heard and McDonald Islands|Heard Island and McDonald Islands
HN HND 504 - Honduras
HK HKG 852 - Hong Kong|Hong Kong SAR|Hong Kong SAR China
HU HUN 36 06 Hungary
IS ISL 354 - Iceland
IN IND 91 0 India
ID IDN 62 0 Indonesia
IR IRN 98 0 Iran|Iran, Islamic Republic of
IQ IRQ 964 0 Iraq
IE IRL 353 0 Ireland|Republic of Ireland|Eire|Ireland, Republic of|Ireland (Republic)
IM IMN 44 0 Isle of Man
IL ISR 972 0 Israel
IT ITA 39 - Italy
JM JAM 1 - Jamaica
JP JPN 81 0 Japan
JE JEY 44 0 Jersey
JO JOR 962 0 Jordan
KZ KAZ 7 8 Kazakhstan
KE KEN 254 0 Kenya
KI KIR 686 0 Kiribati
XK XKX 383 0 Kosovo
KW KWT 965 - Kuwait
KG KGZ 996 0 Kyrgyzstan
LA LAO 856 0 Laos|Lao People's Democratic Republic
LV LVA 371 - Latvia
LB LBN 961 0 Lebanon
LS LSO 266 - Lesotho
LR LBR 231 0 Liberia
LY LBY 218 0 Libya
LI LIE 423 0 Liechtenstein
LT LTU 370 0 Lithuania
LU LUX 352 - Luxembourg
MO MAC 853 - Macao|Macau|Macao SAR China
MG MDG 261 0 Madagascar
MW MWI 265 0 Malawi
MY MYS 60 0 Malaysia
MV MDV 960 - Maldives
ML MLI 223 - Mali
MT MLT 356 - Malta
MH MHL 692 1 Marshall Islands
MQ MTQ 596 0 Martinique
MR MRT 222 - Mauritania
MU MUS 230 - Mauritius
YT MYT 262 0 Mayotte
MX MEX 52 - Mexico
FM FSM 691 - Micronesia|Federated States of Micronesia|Micronesia, Federated States of
MD MDA 373 0 Moldova|Moldova, Republic of
MC MCO 377 0 Monaco
MN MNG 976 0 Mongolia
ME MNE 382 0 Montenegro
MS MSR 1 - Montserrat
MA MAR 212 0 Morocco
MZ MOZ 258 - Mozambique
MM MMR 95 0 Myanmar|Burma|Myanmar (Burma)
NA NAM 264 0 Namibia
NR NRU 674 - Nauru
NP NPL 977 0 Nepal
NL NLD 31 0 Netherlands|Holland|The Netherlands
NC NCL 687 - New Caledonia
NZ NZL 64 0 New Zealand|Aotearoa
NI NIC 505 - Nicaragua
NE NER 227 - Niger
NG NGA 234 0 Nigeria
NU NIU 683 - Niue
NF NFK 672 - Norfolk Island
MP MNP 1 - Northern Mariana Islands
KP PRK 850 0 North Korea|Democratic People's Republic of Korea|Korea, North|Korea, Democratic People's Republic of
MK MKD 389 0 North Macedonia|Macedonia|Republic of North Macedonia
NO NOR 47 - Norway
OM OMN 968 - Oman
PK PAK 92 0 Pakistan
PW PLW 680 - Palau
PS PSE 970 0 Palestine|Palestinian Territories|Palestinian Territory|Palestinian Territory, Occupied|Palestine, State of
PA PAN 507 - Panama
PG PNG 675 - Papua New Guinea
PY PRY 595 0 Paraguay
PE PER 51 0 Peru
PH PHL 63 0 Philippines
PN PCN - - Pitcairn Islands|Pitcairn
PL POL 48 - Poland
PT PRT 351 - Portugal
PR PRI 1 - Puerto Rico
QA QAT 974 - Qatar
CG COG 242 - Republic of the Congo|Congo|Congo - Brazzaville|Congo (Republic)
RE REU 262 0 Réunion
RO ROU 40 0 Romania
RU RUS 7 8 Russia|Russian Federation
RW RWA 250 0 Rwanda
BL BLM 590 0 Saint Barthélemy|St. Barthélemy
SH SHN 290 - Saint Helena|Saint Helena, Ascension and Tristan da Cunha|St. Helena
KN KNA 1 - Saint Kitts and Nevis|St. Kitts & Nevis
LC LCA 1 - Saint Lucia|St. Lucia
MF MAF 590 0 Saint Martin|Saint Martin (French part)|St. Martin
PM SPM 508 0 Saint Pierre and Miquelon|St. Pierre & Miquelon
VC VCT 1 - Saint Vincent and the Grenadines|St. Vincent & Grenadines
WS WSM 685 - Samoa
SM SMR 378 - San Marino
ST STP 239 - São Tomé and Príncipe
SA SAU 966 0 Saudi Arabia
SN SEN 221 - Senegal
RS SRB 381 0 Serbia
SC SYC 248 - Seychelles
SL SLE 232 0 Sierra Leone
SG SGP 65 - Singapore
SX SXM 1 - Sint Maarten|Sint Maarten (Dutch part)
SK SVK 421 0 Slovakia
SI SVN 386 0 Slovenia
SB SLB 677 - Solomon Islands
SO SOM 252 0 Somalia
ZA ZAF 27 0 South Africa|RSA
GS SGS - - South Georgia and South Sandwich Islands|South Georgia and the South Sandwich Islands
KR KOR 82 0 South Korea|Korea|Republic of Korea|Korea, South|Korea, Republic of
SS SSD 211 0 South Sudan
ES ESP 34 - Spain
LK LKA 94 0 Sri Lanka
SD SDN 249 0 Sudan
SR SUR 597 - Suriname
SJ SJM 47 - Svalbard and Jan Mayen
SE SWE 46 0 Sweden
CH CHE 41 0 Switzerland
SY SYR 963 0 Syria|Syrian Arab Republic
TW TWN 886 0 Taiwan|Taiwan, Province of China
TJ TJK 992 - Tajikistan
TZ TZA 255 0 Tanzania|Tanzania, United Republic of
TH THA 66 0 Thailand
TL TLS 670 - Timor-Leste|East Timor
TG TGO 228 - Togo
TK TKL 690 - Tokelau
TO TON 676 - Tonga
TT TTO 1 - Trinidad and Tobago
TN TUN 216 - Tunisia
TR TUR 90 0 Turkey|Türkiye
TM TKM 993 8 Turkmenistan
TC TCA 1 - Turks and Caicos Islands
TV TUV 688 - Tuvalu
UG UGA 256 0 Uganda
UA UKR 380 0 Ukraine
AE ARE 971 0 United Arab Emirates|UAE|Emirates
GB GBR 44 0 United Kingdom|UK|Great Britain|Britain|England|Scotland|Wales|Northern Ireland|United Kingdom of Great Britain and Northern Ireland|United Kingdom (UK)
US USA 1 - United States|USA|United States of America|America|United States (US)|U.S.
UY URY 598 0 Uruguay
UM UMI - - US Outlying Islands|United States Minor Outlying Islands
VI VIR 1 - US Virgin Islands|Virgin Islands, U.S.
UZ UZB 998 - Uzbekistan
VU VUT 678 - Vanuatu
VA VAT 39 - Vatican City|Holy See|Vatican|Holy See (Vatican City State)
VE VEN 58 0 Venezuela|Venezuela, Bolivarian Republic of
VN VNM 84 0 Vietnam
WF WLF 681 - Wallis and Futuna
EH ESH 212 0 Western Sahara
YE YEM 967 0 Yemen
ZM ZMB 260 0 Zambia
ZW ZWE 263 0 Zimbabwe
`.trim().split('\n').map((line) => {
  const [, code, code3, dial, trunk, names] = /^(\S+) (\S+) (\S+) (\S+) (.+)$/.exec(line);
  const [name, ...others] = names.split('|');
  return { code, code3, name, others, dial: dial.replace('-', ''), trunk: trunk.replace('-', '') };
});

// Some countries share a phone code. This one is meant unless something says otherwise.
const MAIN_FOR_DIAL = ['US', 'GB', 'RU', 'IT', 'NO', 'AU', 'MA', 'FI', 'RE', 'GP', 'CW', 'SH'];

// Forms ask for these by name or by short code.
const REGIONS = {
  US: 'AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming',
  CA: 'AB Alberta|BC British Columbia|MB Manitoba|NB New Brunswick|NL Newfoundland and Labrador|NS Nova Scotia|NT Northwest Territories|NU Nunavut|ON Ontario|PE Prince Edward Island|QC Quebec|SK Saskatchewan|YT Yukon',
  AU: 'ACT Australian Capital Territory|NSW New South Wales|NT Northern Territory|QLD Queensland|SA South Australia|TAS Tasmania|VIC Victoria|WA Western Australia',
};

// "Côte d'Ivoire" -> "cote d ivoire", in any alphabet.
const plain = (s) => (s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const COUNTRY_BY_NAME = new Map(COUNTRIES.flatMap((c) =>
  [c.name, ...c.others, c.code, c.code3].map((name) => [plain(name), c])));
const findCountry = (text) => COUNTRY_BY_NAME.get(plain(text));

// A state or province as { code, name }, if it's one that has both.
function findRegion(text, country) {
  const list = (REGIONS[country?.code] || '').split('|').filter(Boolean)
    .map((line) => ({ code: line.split(' ')[0], name: line.slice(line.indexOf(' ') + 1) }));
  return list.find((r) => [r.code, r.name].some((s) => plain(s) === plain(text)));
}
