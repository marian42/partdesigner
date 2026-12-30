// Hands a generated model file over to Prusa EasyPrint or PrusaSlicer.
// See https://slicer.printables.com/developers/import
class PrusaExporter {
    private static readonly IMPORT_URL = "https://slicer.printables.com/import";

    // Submits a form instead of using fetch(), so that the browser follows the redirect to EasyPrint in a new tab.
    // This must be called synchronously from a click handler, otherwise the new tab may be blocked as a popup.
    public static openInEasyPrint(file: File, sourceUrl: string) {
        let form = document.createElement("form");
        form.method = "POST";
        form.action = PrusaExporter.IMPORT_URL;
        form.enctype = "multipart/form-data";
        form.target = "_blank";
        form.style.display = "none";

        // The files of an input element can only be set using a DataTransfer object
        let dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        let fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.name = "file";
        fileInput.files = dataTransfer.files;
        form.appendChild(fileInput);

        PrusaExporter.addField(form, "file_source_name", "Part Designer");
        PrusaExporter.addField(form, "file_source_url", sourceUrl);

        document.body.appendChild(form);
        form.submit();
        form.remove();
    }

    // Uploads the file to temporary storage and launches the PrusaSlicer desktop app, which downloads it from there.
    public static async openInPrusaSlicer(file: File) {
        let formData = new FormData();
        formData.append("file", file);

        let response = await fetch(PrusaExporter.IMPORT_URL, {
            method: "POST",
            headers: { "Accept": "application/json" },
            body: formData
        });
        if (!response.ok) {
            throw new Error("Upload failed: HTTP " + response.status);
        }

        let url: string = (await response.json()).prusaslicer_url;
        if (!url?.startsWith("prusaslicer://")) {
            throw new Error("Unexpected response from the import service");
        }

        let link = document.createElement("a");
        link.href = url;
        link.click();
    }

    // PrusaSlicer is only available for Windows, macOS and Linux
    public static canOpenInPrusaSlicer(): boolean {
        if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
            return false;
        }
        // iPads can identify as Macintosh, but unlike Macs they have a touchscreen
        return !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    }

    private static addField(form: HTMLFormElement, name: string, value: string) {
        let input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
    }
}
