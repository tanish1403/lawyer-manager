
import fitz  # PyMuPDF

def get_nearby_label(page, widget, x_offset=100):
    """
    Attempt to extract a label near the widget.
    This function creates a search rectangle to the left of the widget.
    Adjust x_offset or the rectangle as needed.
    """
    widget_rect = widget.rect
    # Define a rectangle to the left of the widget (adjust dimensions as needed)
    search_rect = fitz.Rect(widget_rect.x0 - x_offset, widget_rect.y0, widget_rect.x0, widget_rect.y1)
    label_text = page.get_text("text", clip=search_rect).strip()
    return label_text

def extract_form_data_with_labels(pdf_path):
    doc = fitz.open(pdf_path)
    extracted_data = {}

    for page in doc:
        for widget in page.widgets():
            if widget.field_name:
                # Get technical field name and value
                tech_name = widget.field_name
                value = widget.field_value

                # Try to extract a nearby label from the page text
                label = get_nearby_label(page, widget)
                # Use the extracted label if found, else fallback to the technical name.
                human_label = label if label else tech_name

                extracted_data[human_label] = value

    return extracted_data

def main():
    pdf_path = "/home/ayuzz/Ayush/Programming/app-repo/scripts/web-scraper/forms/ao_093c_0818_0.pdf"  # update the file path
    form_data = extract_form_data_with_labels(pdf_path)
    # Print formatted output
    import json
    print(json.dumps(form_data, indent=4))

if __name__ == "__main__":
    main()

