bool amplifierReady() {
    auto matches = [](uint8_t reg, uint16_t value) {
        uint8_t data[2]{};
        return M5.In_I2C.readRegister(0x36, reg, data, 2, 400000)
            && ((uint16_t(data[0]) << 8) | data[1]) == value;
    };
    // Match the sample-rate encoding used by M5Unified, not the PCM input rate.
    constexpr uint8_t rates[] = {4,5,6,8,10,11,15,20,22,44};
    const unsigned rate = (M5.Speaker.config().sample_rate + 1102) / 2205;
    size_t idx = 0;
    while (idx < sizeof(rates) && rate > rates[idx]) ++idx;
    if (idx < sizeof(rates) && matches(0x04, 0x4040) && matches(0x05, 0x0008)
        && matches(0x06, 0x14c0 | idx) && matches(0x0c, 0x0064)) return true;

    // A subsequent, explicit request must rerun the amp enable callback.
    // Never retry playback automatically after this failure.
    M5.Speaker.end();
    return false;
}

