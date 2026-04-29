import pcsclite from "pcsclite";

const pcsc = pcsclite();

let latestCard = null;

pcsc.on("reader", (reader) => {
    console.log(`Reader detected: ${reader.name}`);

    reader.on("status", (status) => {
        const changes = reader.state ^ status.state;

        if ((changes & reader.SCARD_STATE_PRESENT) && (status.state & reader.SCARD_STATE_PRESENT)) {

            reader.connect({ share_mode: reader.SCARD_SHARE_SHARED }, (err, protocol) => {
                if (err) return console.error(err);

                const command = Buffer.from([0x00, 0xA4, 0x00, 0x00, 0x02, 0x3F, 0x00]);

                reader.transmit(command, 256, protocol, (err, data) => {
                    if (err) return console.error(err);

                    const parsed = parseMyKad(data);

                    latestCard = parsed;

                    console.log(parsed);
                });
            });
        }
    });
});