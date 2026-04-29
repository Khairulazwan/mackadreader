// app.js
import pcsclite from "pcsclite";
import fs from "fs";
import { execSync } from "child_process";
import { outputFile, patterns, runFile } from "./const.js";

const pcsc = pcsclite();

pcsc.on("reader", (reader) => {
    console.log(`Reader '${reader.name}' detected`);

    reader.on("status", (status) => {
        const changes = reader.state ^ status.state;

        if (changes & reader.SCARD_STATE_PRESENT && status.state & reader.SCARD_STATE_PRESENT) {
            console.log("Card inserted");

            const user = scanIC();
            console.log(`Done: ${user.Name}'s record saved.`);
        }

        if (changes & reader.SCARD_STATE_EMPTY && status.state & reader.SCARD_STATE_EMPTY) {
            console.log("Card removed");
        }
    });
});

function scanIC() {
    execSync(runFile);
    return extractInformation();
}

function extractInformation() {
    let data;
    try {
        data = fs.readFileSync(outputFile, "utf16le");
    } catch (e) {
        console.warn("UTF-16 read failed, fallback to UTF-8");
        data = fs.readFileSync(outputFile, "utf8");
    }

    // Clean Name
    const nameMatch = data.match(patterns.Name);
    const cleanName = nameMatch ? nameMatch[1].replace(/[^a-zA-Z\s'-]/g, '').trim() : '';

    const result = patterns.reduce((acc, { key, pattern }) => {
        if (key === 'Name') {
            acc[key] = cleanName;
            return acc;
        }
        const match = data.match(pattern);
        if (match) {
            acc[key] = match[1].trim().replace(/[\r\n]+/g, ", ").replace(/\t/g, " ");
        }
        return acc;
    }, {});

    const user = {
        Name: cleanName.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
        IC: result.IC,
        Sex: result.Sex.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
        "Old IC": result["OldIC"],
        DOB: result.DOB,
        "State of birth": result["StateOfBirth"]?.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
        "Validity Date": result.ValidityDate,
        Nationality: result.Nationality?.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
        "Ethnic/Race": result.Ethnicity?.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
        Religion: result.Religion?.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
        Address: result.Address?.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
    };

    console.log({ user });
    return user;
}
