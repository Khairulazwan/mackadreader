export function parseMyKad(buffer) {
    const text = buffer.toString("utf8");

    const get = (regex) => {
        const m = text.match(regex);
        return m ? m[1].trim() : "";
    };

    return {
        ReadStatus: "OK",
        CardType: "MyKad",
        IdNo: get(/IC:\s*([0-9\-]+)/i),
        Name: get(/Name:\s*([A-Z\s]+)/i),
        Gender: get(/Sex:\s*(M|F)/i) === "M" ? "L" : "P",
        DateOfBirth: get(/DOB:\s*([0-9\-]+)/i),
        PlaceOfBirth: get(/State.*birth:\s*([A-Z\s]+)/i),
        Citizenship: get(/Nationality:\s*([A-Z\s]+)/i),
        Ethnicity: get(/Ethnic\/Race:\s*([A-Z\s]+)/i),
        Religion: get(/Religion:\s*([A-Z\s]+)/i),
        Address1: get(/Address:\s*([\s\S]+)/i)
    };
}