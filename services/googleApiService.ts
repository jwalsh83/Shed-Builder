// Add type declarations for Google Identity Services to fix namespace errors.
// This ensures TypeScript knows about the `google` global object provided by the GSI script.
declare global {
    namespace google {
        namespace accounts {
            namespace oauth2 {
                interface TokenResponse {
                    access_token: string;
                }
                interface TokenClient {
                    requestAccessToken(options: { prompt: string }): void;
                }
                function initTokenClient(config: {
                    client_id: string;
                    scope: string;
                    callback: (tokenResponse: TokenResponse) => void;
                    error_callback: (error: any) => void;
                }): TokenClient;
            }
        }
    }
}

import { Material } from '../types';

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const DOCS_SCOPE = 'https://www.googleapis.com/auth/documents';
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

let tokenClient: google.accounts.oauth2.TokenClient | null = null;

const getAccessToken = (scope: string): Promise<google.accounts.oauth2.TokenResponse> => {
  return new Promise((resolve, reject) => {
    if (!CLIENT_ID) {
      return reject(new Error("GOOGLE_CLIENT_ID environment variable is not set."));
    }
    if (typeof google === 'undefined' || !google.accounts) {
        return reject(new Error("Google Identity Services library is not loaded."));
    }

    try {
        tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID,
            scope: scope,
            callback: (tokenResponse) => {
                if (tokenResponse && tokenResponse.access_token) {
                    resolve(tokenResponse);
                } else {
                    reject(new Error('Failed to retrieve access token. The user may have denied permission.'));
                }
            },
            error_callback: (error) => {
                console.error("GSI Error:", error);
                reject(new Error(`Authentication failed: ${error.message || 'Please try again.'}`));
            }
        });
        tokenClient.requestAccessToken({ prompt: '' });
    } catch (error) {
        reject(error);
    }
  });
};


export const createGoogleDoc = async (title: string, buildingSteps: string[]): Promise<string> => {
    const tokenResponse = await getAccessToken(DOCS_SCOPE);

    // Step 1: Create an empty document to get its ID
    const createResponse = await fetch('https://docs.googleapis.com/v1/documents', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${tokenResponse.access_token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title }),
    });

    if (!createResponse.ok) {
        throw new Error(`Failed to create Google Doc: ${await createResponse.text()}`);
    }

    const doc = await createResponse.json();
    const documentId = doc.documentId;
    const documentUrl = `https://docs.google.com/document/d/${documentId}/edit`;

    // Step 2: Prepare content and update the document
    const requests = [
        {
            insertText: {
                location: { index: 1 },
                text: buildingSteps.map(step => `${step.replace(/^\d+\.\s*/, '')}\n`).join(''),
            },
        },
        {
            createParagraphBullets: {
                range: {
                    startIndex: 1,
                    endIndex: buildingSteps.join('\n').length,
                },
                bulletPreset: 'NUMBERED_DEFAULT',
            },
        }
    ];

    const updateResponse = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${tokenResponse.access_token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
    });

    if (!updateResponse.ok) {
        console.error("Failed to update Google Doc, but it was created:", await updateResponse.text());
        // We can still return the URL to the (potentially empty) doc
        return documentUrl;
    }

    return documentUrl;
};


export const createGoogleSheet = async (title: string, materials: Material[]): Promise<string> => {
    const tokenResponse = await getAccessToken(SHEETS_SCOPE);

    const headerRow = {
        values: [
            { userEnteredValue: { stringValue: "Item" }, userEnteredFormat: { textFormat: { bold: true } } },
            { userEnteredValue: { stringValue: "Quantity" }, userEnteredFormat: { textFormat: { bold: true } } },
            { userEnteredValue: { stringValue: "Notes" }, userEnteredFormat: { textFormat: { bold: true } } },
        ],
    };

    const dataRows = materials.map(material => ({
        values: [
            { userEnteredValue: { stringValue: material.item } },
            { userEnteredValue: { stringValue: material.quantity } },
            { userEnteredValue: { stringValue: material.notes } },
        ],
    }));

    const sheetData = {
        properties: { title },
        sheets: [{
            properties: { title: 'Materials List' },
            data: [{
                rowData: [headerRow, ...dataRows],
            }],
        }],
    };

    const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${tokenResponse.access_token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(sheetData),
    });

    if (!response.ok) {
        throw new Error(`Failed to create Google Sheet: ${await response.text()}`);
    }

    const spreadsheet = await response.json();
    return spreadsheet.spreadsheetUrl;
};