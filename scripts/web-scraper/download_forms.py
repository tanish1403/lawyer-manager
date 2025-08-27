import requests
from bs4 import BeautifulSoup
import json
import os
import time
import urllib.parse
import pickle

def download_pdf(url, save_path):
    """
    Download a PDF file from the given URL and save it to the specified path
    """
    try:
        response = requests.get(url, stream=True)
        response.raise_for_status()  # Raise an exception for 4XX/5XX responses
        
        # Save the content to a file
        with open(save_path, 'wb') as file:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    file.write(chunk)
        
        return True
    except Exception as e:
        print(f"Error downloading {url}: {e}")
        return False

def main():
    # Create the forms directory if it doesn't exist
    forms_dir = "./forms"
    if not os.path.exists(forms_dir):
        os.makedirs(forms_dir)
    
    # File to store progress information
    progress_file = "download_progress.pkl"
    
    # Set to store successfully downloaded form URLs
    downloaded_forms = set()
    
    # Load previous progress if it exists
    if os.path.exists(progress_file):
        try:
            with open(progress_file, 'rb') as f:
                downloaded_forms = pickle.load(f)
            print(f"Resuming from previous run. {len(downloaded_forms)} forms already downloaded.")
        except Exception as e:
            print(f"Error loading progress file: {e}")
            print("Starting from the beginning.")
    
    # Load the JSON file
    with open('court_forms.json', 'r', encoding='utf-8') as file:
        forms_data = json.load(file)
    
    # Counter for successfully downloaded forms
    success_count = len(downloaded_forms)
    failed_count = 0
    skipped_count = 0
    
    # Loop through each form in the JSON
    total_forms = len(forms_data)
    print(f"Starting to download {total_forms} forms...")
    
    try:
        for i, form in enumerate(forms_data):
            # Get the form URL
            form_url = form['url']
            form_number = form['form_number'].replace(' ', '_')  # Replace spaces with underscores for filename
            
            # Skip if already downloaded
            if form_url in downloaded_forms:
                skipped_count += 1
                print(f"Skipping [{i+1}/{total_forms}]: {form_number} - already downloaded")
                continue
            
            print(f"Processing [{i+1}/{total_forms}]: {form_number} - {form['title']}")
            
            try:
                # Make a request to the form page
                response = requests.get(form_url)
                
                if response.status_code == 200:
                    # Parse the HTML
                    soup = BeautifulSoup(response.text, 'html.parser')
                    
                    # Find the download button with the specific data-component-id
                    download_link = soup.find('a', {'data-component-id': 'uscgov:download-button', 'class': 'button button--download'})
                    
                    if download_link:
                        # Get the href attribute (PDF URL)
                        pdf_url = download_link.get('href')
                        
                        # If it's a relative URL, make it absolute
                        if pdf_url.startswith('/'):
                            pdf_url = f"https://www.uscourts.gov{pdf_url}"
                        
                        # Extract filename from URL
                        filename = os.path.basename(urllib.parse.urlparse(pdf_url).path)
                        
                        # If filename doesn't end with .pdf, use form number
                        if not filename.lower().endswith('.pdf'):
                            filename = f"{form_number}.pdf"
                        
                        # Save path for the PDF
                        save_path = os.path.join(forms_dir, filename)
                        
                        print(f"  Downloading PDF: {pdf_url}")
                        
                        # Download the PDF
                        if download_pdf(pdf_url, save_path):
                            success_count += 1
                            # Mark as downloaded
                            downloaded_forms.add(form_url)
                            # Save progress
                            with open(progress_file, 'wb') as f:
                                pickle.dump(downloaded_forms, f)
                            print(f"  Saved to: {save_path}")
                        else:
                            failed_count += 1
                            print(f"  Failed to download PDF")
                    else:
                        print(f"  No download button found on page")
                        failed_count += 1
                else:
                    print(f"  Failed to access form page. Status code: {response.status_code}")
                    failed_count += 1
                    
                # Add a small delay to be nice to the server
                time.sleep(1)
                    
            except Exception as e:
                print(f"  Error processing {form_url}: {e}")
                failed_count += 1
        
    except KeyboardInterrupt:
        print("\nDownload interrupted by user.")
    except Exception as e:
        print(f"\nUnexpected error: {e}")
    finally:
        # Save progress before exiting, even if interrupted
        with open(progress_file, 'wb') as f:
            pickle.dump(downloaded_forms, f)
        
        print(f"\nDownload summary:")
        print(f"- Successfully downloaded: {success_count} forms")
        print(f"- Failed: {failed_count} forms")
        print(f"- Skipped (already downloaded): {skipped_count} forms")
        print(f"- Progress saved to: {progress_file}")
        print(f"- To resume, simply run this script again.")

if __name__ == "__main__":
    main()