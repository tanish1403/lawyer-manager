import requests
from bs4 import BeautifulSoup
import json

def scrape_regular_forms(url="https://www.uscourts.gov/forms-rules/forms"):
    """
    Scrape the regular forms from the uscourts.gov website (total 296 forms)
    """
    # Send a request to the website
    response = requests.get(url)
    forms_data = []

    # Check if the request was successful
    if response.status_code == 200:
        # Parse the HTML content
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Find all table rows
        rows = soup.find_all('tr')
        
        # Loop through each row and extract the information
        for row in rows:
            # Extract the form number (first td)
            form_number_cell = row.find('td')
            if form_number_cell:
                form_number = form_number_cell.text.strip()
                
                # Find all cells with the class 'views-field-title'
                title_cells = row.find_all('td', class_='views-field-title')
                
                if len(title_cells) >= 1:
                    # First title cell might contain the link
                    link_element = title_cells[0].find('a')
                    
                    if link_element:
                        title = link_element.text.strip()
                        href = link_element.get('href')
                        
                        # For relative URLs, add the base URL
                        if href.startswith('/'):
                            href = f"https://www.uscourts.gov{href}"
                        
                        # Get the category from the second title cell if it exists
                        category = title_cells[1].text.strip() if len(title_cells) > 1 else "No category"
                        
                        # Add the data to our list
                        forms_data.append({
                            'form_number': form_number,
                            'title': title,
                            'url': href,
                            'category': category
                        })
        
        print(f"Successfully scraped {len(forms_data)} regular forms")
    else:
        print(f"Failed to retrieve the webpage. Status code: {response.status_code}")
    
    return forms_data

def scrape_superseded_bankruptcy_forms(url="https://www.uscourts.gov/forms/superseded-bankruptcy-forms"):
    """
    Scrape the superseded bankruptcy forms from the uscourts.gov website
    """
    # Send a request to the website
    response = requests.get(url)
    forms_data = []

    # Check if the request was successful
    if response.status_code == 200:
        # Parse the HTML content
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Find all table rows - using the same table structure from the provided HTML
        rows = soup.find_all('tr')
        
        # Loop through each row and extract the information
        for row in rows:
            # Skip header rows
            if row.find('th'):
                continue
                
            # Extract the form number (first td)
            form_number_cell = row.find('td')
            if form_number_cell:
                form_number = form_number_cell.text.strip()
                
                # Find all cells with the views-field-title class - matching the HTML structure
                title_cells = row.find_all('td', class_='views-field-title')
                
                if title_cells:
                    # First title cell might contain the link
                    link_element = title_cells[0].find('a')
                    
                    if link_element:
                        title = link_element.text.strip()
                        href = link_element.get('href')
                        
                        # For relative URLs, add the base URL
                        if href.startswith('/'):
                            href = f"https://www.uscourts.gov{href}"
                        
                        # Get the category - we know these are all Superseded Bankruptcy Forms
                        category = "Superseded Bankruptcy Forms"
                        
                        # Add the data to our list
                        forms_data.append({
                            'form_number': form_number,
                            'title': title,
                            'url': href,
                            'category': category
                        })
        
        print(f"Successfully scraped {len(forms_data)} superseded bankruptcy forms")
    else:
        print(f"Failed to retrieve the webpage. Status code: {response.status_code}")
    
    return forms_data

def main():
    # Scrape regular forms
    regular_forms = scrape_regular_forms()
    
    # Scrape superseded bankruptcy forms
    superseded_forms = scrape_superseded_bankruptcy_forms()
    
    # Combine the results
    all_forms = regular_forms + superseded_forms
    
    # Save the combined data to a JSON file
    with open('court_forms.json', 'w', encoding='utf-8') as json_file:
        json.dump(all_forms, json_file, indent=4, ensure_ascii=False)
    
    print(f"Total forms saved to court_forms.json: {len(all_forms)}")

if __name__ == "__main__":
    main()