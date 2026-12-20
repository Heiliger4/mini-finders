"use client";

import { Circle, Document, Link, Page, Path, Svg, Text, View } from "@react-pdf/renderer";
import { BLUE, full, INK, Mark, sans, savePdf, serif, SOFT } from "@/components/pdf/kit";

type Props = { name: string; date: string; code: string };

export const certificatePdf = (p: Props) => savePdf(`Finders certificate - ${p.name}`, p.name, () => <CertificatePdf {...p} />);

function CertificatePdf({ name, date, code }: Props) {
  const link = full(`/certificates/${code}`);
  return (
    <Document title={`Certificate, ${name}`} author="Finders" creator="Finders" producer="Finders" language="en">
      <Page size="A4" orientation="landscape" style={{ fontFamily: sans(), fontSize: 12, lineHeight: 1.5, color: INK, backgroundColor: "#fffdf7", padding: 26 }}>
        <View style={{ flex: 1, border: `2pt solid ${BLUE}`, padding: 5 }}>
          <View style={{ flex: 1, border: `0.75pt solid ${BLUE}`, paddingHorizontal: 54, paddingVertical: 38, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 }}><Mark size={26} /><Text style={{ fontFamily: serif(), fontSize: 20 }}>Finders</Text></View>
            <View style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 14, color: SOFT }}>This shows that</Text>
              <Text style={{ fontFamily: serif(), fontSize: name.length > 32 ? 30 : 44, lineHeight: 1.2, textAlign: "center", marginVertical: 12 }}>{name}</Text>
              <Text style={{ fontSize: 14, color: SOFT, textAlign: "center", maxWidth: 400 }}>finished the six parts of the Finders counsellor course and passed each test.</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
              <View>
                <Text style={{ fontWeight: 600 }}>{date}</Text>
                <Text style={{ fontSize: 10, color: SOFT }}>Code {code}</Text>
                <Link src={link} style={{ fontSize: 10, color: BLUE, textDecoration: "none" }}>Check it at {link.replace(/^https?:\/\//, "")}</Link>
              </View>
              <Svg viewBox="0 0 60 60" style={{ width: 74, height: 74 }}>
                <Circle cx={30} cy={30} r={27} fill="none" stroke={BLUE} strokeWidth={2} strokeDasharray="3 2.4" />
                <Circle cx={30} cy={30} r={21} fill={BLUE} />
                <Path d="M21 30.5l6.4 6.4L40 24" fill="none" stroke="#fffdf7" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
