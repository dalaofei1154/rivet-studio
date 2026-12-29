#pragma once
#include <drivers/FTServo_Arduino/src/SCSCL.h>
#include <esp_timer.h>

// Leave SCS framing, status, packet validation, all writes and the timed
// sync-read overload in the BSP. Only drain more than one ready byte at once.
class BurstBus final : public SCSCL {
protected:
    using SCSerial::readSCS;
    int readSCS(unsigned char* dst, int count) override {
        if (uart_num >= UART_NUM_MAX || count <= 0) return 0;
        int done = 0;
        int64_t last = esp_timer_get_time() / 1000;
        unsigned char discard[16];
        while (done < count) {
            if (esp_timer_get_time() / 1000 - last > static_cast<int64_t>(IOTimeOut)) break;
            size_t ready = 0;
            if (uart_get_buffered_data_len(uart_num, &ready) != ESP_OK) break;
            if (ready) {
                size_t take = static_cast<size_t>(count - done);
                if (take > ready) take = ready;
                if (!dst && take > sizeof(discard)) take = sizeof(discard);
                int got = uart_read_bytes(uart_num, dst ? dst + done : discard, take, 0);
                if (got < 0 || static_cast<size_t>(got) > take) break;
                if (got > 0) {
                    done += got;
                    last = esp_timer_get_time() / 1000;
                    continue;
                }
            }
            vTaskDelay(pdMS_TO_TICKS(1));
        }
        return done;
    }
};
