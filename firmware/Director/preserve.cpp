// Link with build.py. Arduino may try to erase NVS before setup on a version
// mismatch or no free pages. M5GFX may also try to cache a detected board.
// RS2 does not need any of these writes. These wrappers only protect calls
// routed through the linked APIs. They do not control the bootloader or ROM.
#include <esp_partition.h>
#include <esp_core_dump.h>
#include <esp_attr.h>
#include <nvs.h>

extern "C" {
esp_err_t __real_nvs_open(const char *, nvs_open_mode_t, nvs_handle_t *);
esp_err_t __wrap_nvs_open(const char *name, nvs_open_mode_t mode, nvs_handle_t *handle) {
    if (mode != NVS_READONLY) return ESP_ERR_NVS_READ_ONLY;
    return __real_nvs_open(name, mode, handle);
}
esp_err_t __wrap_esp_partition_erase_range(const esp_partition_t *, size_t, size_t) {
    return ESP_ERR_NOT_SUPPORTED;
}
esp_err_t __wrap_esp_partition_write(const esp_partition_t *, size_t, const void *, size_t) {
    return ESP_ERR_NOT_SUPPORTED;
}
esp_err_t __wrap_esp_partition_write_raw(const esp_partition_t *, size_t, const void *, size_t) {
    return ESP_ERR_NOT_SUPPORTED;
}
// Avoid Arduino's implicit OTA confirmation. The maintenance tool requires
// a confirmed slot before installation and never stages a pending update.
bool verifyRollbackLater() { return true; }
// The packaged SDK otherwise stores task memory in the flash crash partition.
// Leave an existing dump alone. This only suppresses new RS2 flash dumps.
void IRAM_ATTR __wrap_esp_core_dump_write(panic_info_t *) {}
}
