// Every country, with its ISO code (for the flag) and region, for filters and flags.

export const WORLD_REGIONS = ["Europe", "North America", "Asia", "Africa", "South America", "Australia & Oceania"] as const;
export type WorldRegion = (typeof WORLD_REGIONS)[number];
export type Country = { code: string; name: string; region: WorldRegion };

const TABLE: Record<WorldRegion, string> = {
  Europe:
    "al:Albania|ad:Andorra|at:Austria|by:Belarus|be:Belgium|ba:Bosnia and Herzegovina|bg:Bulgaria|hr:Croatia|cy:Cyprus|cz:Czech Republic|dk:Denmark|ee:Estonia|fi:Finland|fr:France|de:Germany|gr:Greece|hu:Hungary|is:Iceland|ie:Ireland|it:Italy|xk:Kosovo|lv:Latvia|li:Liechtenstein|lt:Lithuania|lu:Luxembourg|mt:Malta|md:Moldova|mc:Monaco|me:Montenegro|nl:Netherlands|mk:North Macedonia|no:Norway|pl:Poland|pt:Portugal|ro:Romania|ru:Russia|sm:San Marino|rs:Serbia|sk:Slovakia|si:Slovenia|es:Spain|se:Sweden|ch:Switzerland|ua:Ukraine|gb:United Kingdom|va:Vatican City",
  "North America":
    "ag:Antigua and Barbuda|bs:Bahamas|bb:Barbados|bz:Belize|ca:Canada|cr:Costa Rica|cu:Cuba|dm:Dominica|do:Dominican Republic|sv:El Salvador|gd:Grenada|gt:Guatemala|ht:Haiti|hn:Honduras|jm:Jamaica|mx:Mexico|ni:Nicaragua|pa:Panama|kn:Saint Kitts and Nevis|lc:Saint Lucia|vc:Saint Vincent and the Grenadines|tt:Trinidad and Tobago|us:United States",
  Asia:
    "af:Afghanistan|am:Armenia|az:Azerbaijan|bh:Bahrain|bd:Bangladesh|bt:Bhutan|bn:Brunei|kh:Cambodia|cn:China|ge:Georgia|hk:Hong Kong|in:India|id:Indonesia|ir:Iran|iq:Iraq|il:Israel|jp:Japan|jo:Jordan|kz:Kazakhstan|kw:Kuwait|kg:Kyrgyzstan|la:Laos|lb:Lebanon|mo:Macau|my:Malaysia|mv:Maldives|mn:Mongolia|mm:Myanmar|np:Nepal|kp:North Korea|om:Oman|pk:Pakistan|ps:Palestine|ph:Philippines|qa:Qatar|sa:Saudi Arabia|sg:Singapore|kr:South Korea|lk:Sri Lanka|sy:Syria|tw:Taiwan|tj:Tajikistan|th:Thailand|tl:Timor-Leste|tr:Turkey|tm:Turkmenistan|ae:United Arab Emirates|uz:Uzbekistan|vn:Vietnam|ye:Yemen",
  Africa:
    "dz:Algeria|ao:Angola|bj:Benin|bw:Botswana|bf:Burkina Faso|bi:Burundi|cv:Cabo Verde|cm:Cameroon|cf:Central African Republic|td:Chad|km:Comoros|cg:Congo|cd:DR Congo|ci:Côte d'Ivoire|dj:Djibouti|eg:Egypt|gq:Equatorial Guinea|er:Eritrea|sz:Eswatini|et:Ethiopia|ga:Gabon|gm:Gambia|gh:Ghana|gn:Guinea|gw:Guinea-Bissau|ke:Kenya|ls:Lesotho|lr:Liberia|ly:Libya|mg:Madagascar|mw:Malawi|ml:Mali|mr:Mauritania|mu:Mauritius|ma:Morocco|mz:Mozambique|na:Namibia|ne:Niger|ng:Nigeria|rw:Rwanda|st:Sao Tome and Principe|sn:Senegal|sc:Seychelles|sl:Sierra Leone|so:Somalia|za:South Africa|ss:South Sudan|sd:Sudan|tz:Tanzania|tg:Togo|tn:Tunisia|ug:Uganda|zm:Zambia|zw:Zimbabwe",
  "South America": "ar:Argentina|bo:Bolivia|br:Brazil|cl:Chile|co:Colombia|ec:Ecuador|gy:Guyana|py:Paraguay|pe:Peru|sr:Suriname|uy:Uruguay|ve:Venezuela",
  "Australia & Oceania":
    "au:Australia|fj:Fiji|ki:Kiribati|mh:Marshall Islands|fm:Micronesia|nr:Nauru|nz:New Zealand|pw:Palau|pg:Papua New Guinea|ws:Samoa|sb:Solomon Islands|to:Tonga|tv:Tuvalu|vu:Vanuatu",
};

export const WORLD_COUNTRIES: Country[] = WORLD_REGIONS.flatMap((region) =>
  TABLE[region].split("|").map((entry) => ({ code: entry.slice(0, 2), name: entry.slice(3), region })),
).sort((a, b) => a.name.localeCompare(b.name, "en"));

// Other names sources use for the same place.
const ALIASES: Record<string, string> = {
  uk: "United Kingdom", "great britain": "United Kingdom", england: "United Kingdom", scotland: "United Kingdom", wales: "United Kingdom",
  usa: "United States", us: "United States", "united states of america": "United States",
  uae: "United Arab Emirates", korea: "South Korea", "republic of korea": "South Korea", czechia: "Czech Republic", "türkiye": "Turkey", turkiye: "Turkey",
  "the netherlands": "Netherlands", holland: "Netherlands", "viet nam": "Vietnam", "russian federation": "Russia", "people's republic of china": "China",
  "cape verde": "Cabo Verde", "ivory coast": "Côte d'Ivoire", "democratic republic of the congo": "DR Congo", "democratic republic of congo": "DR Congo",
};

export function findCountry(name?: string | null) {
  const key = (name ?? "").trim().toLowerCase();
  if (!key) return undefined;
  const wanted = (ALIASES[key] ?? key).toLowerCase();
  return WORLD_COUNTRIES.find((c) => c.name.toLowerCase() === wanted);
}

/** Every spelling to look for in a listing when someone picks this country. */
export function countrySpellings(name: string) {
  const country = findCountry(name);
  if (!country) return [name];
  // Two-letter names would match inside other words.
  const others = Object.entries(ALIASES).filter(([alias, to]) => to === country.name && alias.length > 3).map(([alias]) => alias);
  return [country.name, ...others];
}

/** Countries whose name contains this one: Niger is inside Nigeria. */
export function lookalikes(name: string) {
  const low = name.toLowerCase();
  return WORLD_COUNTRIES.filter((c) => c.name.toLowerCase() !== low && c.name.toLowerCase().includes(low)).map((c) => c.name);
}
