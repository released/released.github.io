"""Explicitly generate smaller reading previews; original resources are immutable."""
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / 'assets' / 'previews'
SOURCES = (
    'slide_Nuvoton_AEC_NR_operation/img/evb_1.jpg',
    'notices_i2c/assets/pmbus.png',
    'slide_Nuvoton_AEC_NR_operation/img/GoldWave_03.jpg',
    'slide_RL78/img/project_copy_5.png',
    'slide_Nuvoton_AEC_NR_operation/img/GoldWave_04.jpg',
    'slide_Nuvoton_AEC_NR_operation/img/USB_01.jpg',
    'slide_simple_renesas_isp_tool/img/benchmark_mcu_log.jpg',
    'slide_RH850_UART_DMA/img/Memory_Map_F1KH_D8.jpg',
    'slide_RH850_F1KM_Memory_map/img/Memory_Map_F1KH_D8.jpg',
    'slide_simple_renesas_isp_tool/images/custom_transfer/CAN_custom_transfer_1.png',
    'slide_simple_renesas_isp_tool/images/custom_transfer/CAN_custom_transfer_2.png',
    'slide_boot_loader_for_RL78/img/flash_library_03.jpg',
    'slide_boot_loader_for_RL78/img/flash_library_04.jpg',
    'slide_boot_loader_for_RL78/img/boot_property_link_02_1.jpg',
    'slide_boot_loader_for_RL78/img/F13_FSL_2.jpg',
    'slide_boot_loader_for_RL78/img/LA_s_3_SIGNATURE_RESPOND_2.jpg',
    'slide_boot_loader_for_RL78/img/boot_i2c_command_packet.jpg',
    'slide_boot_loader_for_RL78/img/boot_i2c_data_packet.jpg',
    'slide_RH850/img/slide_extend_RH850142_1.png',
    'slide_RH850/img/slide_extend_RH850142_2.png',
    'slide_RH850/img/slide_extend_RH850143.png',
    'slide_Nuvoton_secure_boot_operation_M480/assets/screenshots/icp-main-redacted.png',
    'slide_Nuvoton_DSpotter_operation/img/dsmt-open-project.png',
    'slide_Nuvoton_peripheral_view_under_debug_mode/img/nueclipse_open_peripheral_view_1.jpg',
    'slide_Nuvoton_peripheral_view_under_debug_mode/img/nueclipse_open_peripheral_view_6_pwm0.jpg',
    'slide_RH850_F1KM_Memory_map/img/Memory_Map_F1KM_S4.jpg',
    'slide_RH850_UART_DMA/img/Memory_Map_F1KM_S4.jpg',
    'slide_Nuvoton_peripheral_view_under_debug_mode/img/nueclipse_open_peripheral_view_7_pwm0.jpg',
    'slide_Nuvoton_peripheral_view_under_debug_mode/img/nueclipse_open_peripheral_view_5_sys.jpg',
    'faq_renesas/img/RH850_CAN_TDC_2.jpg',
    'slide_Nuvoton_peripheral_view_under_debug_mode/img/nueclipse_open_peripheral_view_8_pwm0.jpg',
    'faq_renesas/img/RH850_CAN_DATA_BIT_1.jpg',
    'slide_Nuvoton_peripheral_view_under_debug_mode/img/nueclipse_open_peripheral_view_2_clk.jpg',
)

# ADC screenshots fit the reader's content width; retain the original in the viewer.
WIDTH_OVERRIDES = {name: 960 for name in SOURCES if name.startswith('slide_RH850/')}
WIDTH_OVERRIDES.update({
    'slide_Nuvoton_secure_boot_operation_M480/assets/screenshots/icp-main-redacted.png': 960,
    'slide_Nuvoton_DSpotter_operation/img/dsmt-open-project.png': 960,
})


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    from io import BytesIO

    records = {}
    generated = {}
    for name in SOURCES:
        original = ROOT / name
        data = original.read_bytes()
        source_hash = digest(data)
        with Image.open(original) as image:
            width = WIDTH_OVERRIDES.get(name, 1280)
            if image.getexif().get(274, 1) != 1 or image.width <= width:
                raise ValueError(f'Unexpected image dimensions or orientation: {name}')
            height = round(width * image.height / image.width)
            mode = 'RGBA' if 'A' in image.getbands() else 'RGB'
            preview = image.convert(mode).resize((width, height), Image.Resampling.LANCZOS)
            buffer = BytesIO()
            preview.save(buffer, format='WEBP', lossless=original.suffix.lower() == '.png', quality=90, method=6)
        content = buffer.getvalue()
        if len(content) >= len(data):
            raise ValueError(f'Preview is not smaller: {name}')
        preview_hash = digest(content)
        path = f'assets/previews/{preview_hash[:24]}.webp'
        generated[path] = content
        records[name] = {'source_sha256': source_hash, 'path': path, 'sha256': preview_hash,
                         'width': width, 'height': height}
    DEST.mkdir(parents=True, exist_ok=True)
    for name, content in generated.items():
        target = ROOT / name
        if target.exists() and target.read_bytes() != content:
            raise ValueError(f'Existing preview hash mismatch: {name}')
        if not target.exists():
            target.write_bytes(content)
    (DEST / 'manifest.json').write_text(json.dumps(records, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f'Prepared {len(generated)} unique previews for {len(records)} originals')


if __name__ == '__main__':
    main()
