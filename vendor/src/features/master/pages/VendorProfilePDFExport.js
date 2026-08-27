// Install required dependencies:
// npm install jspdf jspdf-autotable html2canvas pdf-lib mammoth

import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { PDFDocument } from 'pdf-lib';
import mammoth from 'mammoth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
/**
 * Converts image URL to base64
 */
const getBase64FromUrl = async (url) => {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error('Error converting image to base64:', error);
        return null;
    }
};

/**
 * Generate signed URL for authenticated resources
 */
const getSignedUrl = async (publicId) => {
    try {
        // Replace with your actual API endpoint
        const response = await fetch(`${API_BASE_URL}/upload/get-signedurl?file=${encodeURIComponent(publicId)}`);
        const data = await response.json();
        return data.signedUrl || null;
    } catch (error) {
        console.error('Error getting signed URL:', error);
        return null;
    }
};

/**
 * Fetches PDF as ArrayBuffer (handles authenticated URLs)
 */
const getPDFArrayBuffer = async (url, publicId) => {
    try {
        let fetchUrl = url;

        // Check if URL is authenticated (contains /authenticated/)
        if (url.includes('/authenticated/') || url.includes('/raw/authenticated/')) {
            console.log('Authenticated PDF detected, getting signed URL...');
            const signedUrl = await getSignedUrl(publicId);
            if (signedUrl) {
                fetchUrl = signedUrl;
                console.log('Using signed URL for PDF');
            } else {
                console.error('Failed to get signed URL');
                return null;
            }
        }

        const response = await fetch(fetchUrl);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.arrayBuffer();
    } catch (error) {
        console.error('Error fetching PDF:', error);
        return null;
    }
};

/**
 * Converts DOCX to images using mammoth and canvas
 */
const convertDocxToImages = async (url) => {
    try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();

        // Convert DOCX to HTML
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const html = result.value;

        // Create a temporary container
        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.left = '-9999px';
        container.style.width = '800px';
        container.style.padding = '40px';
        container.style.backgroundColor = 'white';
        container.style.fontFamily = 'Arial, sans-serif';
        container.innerHTML = html;
        document.body.appendChild(container);

        // Convert to canvas
        const canvas = await html2canvas(container, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });

        // Clean up
        document.body.removeChild(container);

        // Convert canvas to base64
        return canvas.toDataURL('image/jpeg', 0.95);
    } catch (error) {
        console.error('Error converting DOCX:', error);
        return null;
    }
};

/**
 * Adds a section header to the PDF
 */
const addSectionHeader = (doc, text, y) => {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text(text, 15, y);
    doc.setLineWidth(0.5);
    doc.line(15, y + 2, 195, y + 2);
    return y + 10;
};

/**
 * Adds a field to the PDF
 */
const addField = (doc, label, value, x, y, maxWidth = 85) => {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(60, 60, 60);
    doc.text(label + ':', x, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    const displayValue = value || 'N/A';
    const wrappedText = doc.splitTextToSize(displayValue, maxWidth);
    doc.text(wrappedText, x, y + 5);

    return y + 5 + (wrappedText.length * 5);
};

/**
 * Adds an image to the PDF
 */
const addImageToPDF = async (doc, imageUrl, x, y, width, height, label) => {
    if (!imageUrl) return y;

    try {
        const base64Image = await getBase64FromUrl(imageUrl);
        if (base64Image) {
            if (label) {
                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(0, 0, 0);
                doc.text(label + ':', x, y);
                y += 5;
            }

            doc.addImage(base64Image, 'JPEG', x, y, width, height);
            return y + height + 10;
        }
    } catch (error) {
        console.error(`Error adding ${label}:`, error);
    }
    return y;
};

/**
 * Format date for display
 */
const formatDate = (date) => {
    if (!date) return 'N/A';
    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'N/A';
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
        return 'N/A';
    }
};

/**
 * Format company/business type
 */
const formatEnumValue = (value) => {
    if (!value) return 'N/A';
    return value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

/**
 * Process and embed a document into the main PDF
 */
const processDocument = async (document, documentIndex) => {
    const docUrl = document.url;
    const docPublicId = document.publicId;
    const docType = document.type || 'Document';

    // Determine file type from URL, publicId extension, or resourceType
    const isPDF = docUrl.match(/\.pdf$/i) || docPublicId?.match(/\.pdf$/i) || document.resourceType === 'pdf' ||
        (document.resourceType === 'raw' && docPublicId?.includes('.pdf'));
    const isImage = docUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) ||
        docPublicId?.match(/\.(jpg|jpeg|png|gif|webp)$/i) ||
        document.resourceType === 'image' ||
        (document.resourceType === 'raw' && !docPublicId?.includes('.pdf'));
    const isDocx = docUrl.match(/\.(docx|doc)$/i) || docPublicId?.match(/\.(docx|doc)$/i) || document.resourceType === 'docx';

    console.log(`Processing document ${documentIndex + 1}:`, {
        type: docType,
        isPDF,
        isImage,
        isDocx,
        url: docUrl,
        publicId: docPublicId
    });

    try {
        if (isPDF) {
            // Handle PDF documents - return bytes to merge later
            console.log(`Fetching PDF document: ${docType}`);
            const pdfBytes = await getPDFArrayBuffer(docUrl, docPublicId);
            if (pdfBytes) {
                console.log(`Successfully loaded PDF: ${docType}, size: ${pdfBytes.byteLength} bytes`);
                return {
                    type: 'pdf',
                    bytes: pdfBytes,
                    docType: formatEnumValue(docType),
                    verified: document.verified
                };
            } else {
                console.error(`Failed to load PDF: ${docType}`);
                return {
                    type: 'error',
                    docType: formatEnumValue(docType),
                    verified: document.verified,
                    error: 'Failed to load PDF document'
                };
            }
        } else if (isImage) {
            // Handle image documents - images don't need signed URLs from Cloudinary
            console.log(`Fetching image document: ${docType}`);
            const base64Image = await getBase64FromUrl(docUrl);
            if (base64Image) {
                console.log(`Successfully loaded image: ${docType}`);
                return {
                    type: 'image',
                    base64: base64Image,
                    docType: formatEnumValue(docType),
                    verified: document.verified
                };
            } else {
                console.error(`Failed to load image: ${docType}`);
                return {
                    type: 'error',
                    docType: formatEnumValue(docType),
                    verified: document.verified,
                    error: 'Failed to load image document'
                };
            }
        } else if (isDocx) {
            // Handle DOCX documents - convert to image
            console.log(`Converting DOCX document: ${docType}`);
            const docxImage = await convertDocxToImages(docUrl);
            if (docxImage) {
                console.log(`Successfully converted DOCX: ${docType}`);
                return {
                    type: 'image',
                    base64: docxImage,
                    docType: formatEnumValue(docType),
                    verified: document.verified
                };
            } else {
                console.error(`Failed to convert DOCX: ${docType}`);
                return {
                    type: 'error',
                    docType: formatEnumValue(docType),
                    verified: document.verified,
                    error: 'Failed to convert DOCX document'
                };
            }
        }
    } catch (error) {
        console.error(`Error processing document ${documentIndex}:`, error);
        return {
            type: 'error',
            docType: formatEnumValue(docType),
            verified: document.verified,
            error: error.message
        };
    }

    return null;
};

/**
 * Main function to export vendor profile to PDF
 */
export const exportVendorProfileToPDF = async (vendorData) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    let yPosition = 20;

    // Add title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 51, 153);
    doc.text('Vendor Profile & Application', 105, yPosition, { align: 'center' });
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Nasa Nepal.com', 105, yPosition, { align: 'center' });
    yPosition += 15;

    // Authorization Letter Header
    yPosition = addSectionHeader(doc, 'Vendor Application Letter', yPosition);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);

    const addressParts = [
        vendorData.registeredAddress?.street,
        vendorData.registeredAddress?.city,
        vendorData.registeredAddress?.state,
        vendorData.registeredAddress?.postalCode
    ].filter(Boolean);

    const addressString = addressParts.length > 0 ? addressParts.join(', ') : '[Registered Address]';

    const letterText = `We, ${vendorData.vendorName || '[Company/Shop Name]'}, having our registered office at ${addressString}, registration number ${vendorData.panVatNo || '[PAN/VAT Number]'}, hereby authorize Mr./Ms. ${vendorData.accountManagerName || '[Full Name of Representative]'
        } to act as our official representative for all matters related to our participation in your e-commerce platform. The authorized representative will be responsible for handling account creation, product listings, correspondence, order management, and all other communication with your marketplace team.`;

    const wrappedLetter = doc.splitTextToSize(letterText, 180);
    doc.text(wrappedLetter, 15, yPosition);
    yPosition += wrappedLetter.length * 5 + 10;

    // Check if we need a new page
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    // Company Information Section
    yPosition = addSectionHeader(doc, 'Company/Shop Information', yPosition);

    yPosition = addField(doc, 'Company/Shop Name', vendorData.vendorName, 15, yPosition);
    yPosition = addField(doc, 'Email', vendorData.vendorEmail, 15, yPosition);
    yPosition = addField(doc, 'Phone', vendorData.vendorPhone, 15, yPosition);
    yPosition = addField(doc, 'Company Type', formatEnumValue(vendorData.companyType), 15, yPosition);
    yPosition = addField(doc, 'Business Type', formatEnumValue(vendorData.businessType), 15, yPosition);
    yPosition = addField(doc, 'PAN/VAT Number', vendorData.panVatNo, 15, yPosition);
    yPosition = addField(doc, 'Registration Date', formatDate(vendorData.registrationDate), 15, yPosition);
    yPosition = addField(doc, 'Delivery Options', vendorData.deliveryOptions === 'vendor' ? 'Vendor Delivery' : 'Platform Delivery', 15, yPosition);
    yPosition += 5;

    // Check for new page
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    // Proprietor Information
    yPosition = addSectionHeader(doc, 'Owner/Proprietor Information', yPosition);

    yPosition = addField(doc, 'Name', vendorData.proprietorName, 15, yPosition);
    yPosition = addField(doc, 'Email', vendorData.proprietorEmail, 15, yPosition);
    yPosition = addField(doc, 'Phone', vendorData.proprietorPhone, 15, yPosition);
    yPosition += 5;

    // Check for new page
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    // Account Manager Information
    yPosition = addSectionHeader(doc, 'Account Manager Information', yPosition);
    yPosition = addField(doc, 'Name', vendorData.accountManagerName, 15, yPosition);
    yPosition += 10;

    // Check for new page
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    // Bank Information
    yPosition = addSectionHeader(doc, 'Bank Information', yPosition);

    yPosition = addField(doc, 'Bank Name', vendorData.bankName, 15, yPosition);
    yPosition = addField(doc, 'Account Number', vendorData.accountNumber, 15, yPosition);
    yPosition = addField(doc, 'Account Holder Name', vendorData.accountHolderName, 15, yPosition);
    yPosition += 10;

    // Check for new page
    if (yPosition > 220) {
        doc.addPage();
        yPosition = 20;
    }

    // Add Payment QR Code if available
    if (vendorData.paymentQR?.url) {
        yPosition = await addImageToPDF(doc, vendorData.paymentQR.url, 15, yPosition, 50, 50, 'Payment QR Code');
        yPosition += 5;
    }

    // Check for new page
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    // Registered Address
    yPosition = addSectionHeader(doc, 'Registered Address', yPosition);

    if (vendorData.registeredAddress) {
        yPosition = addField(doc, 'Street', vendorData.registeredAddress.street, 15, yPosition);
        yPosition = addField(doc, 'City', vendorData.registeredAddress.city, 15, yPosition);
        yPosition = addField(doc, 'State/Province', vendorData.registeredAddress.state, 15, yPosition);
        yPosition = addField(doc, 'Postal Code', vendorData.registeredAddress.postalCode, 15, yPosition);
        yPosition = addField(doc, 'Country', vendorData.registeredAddress.country, 15, yPosition);
        yPosition = addField(doc, 'Landmark', vendorData.registeredAddress.landmark, 15, yPosition);
    }
    yPosition += 5;

    // Check for new page
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    // Physical Address
    yPosition = addSectionHeader(doc, 'Physical Address', yPosition);

    if (vendorData.physicalAddress) {
        yPosition = addField(doc, 'Street', vendorData.physicalAddress.street, 15, yPosition);
        yPosition = addField(doc, 'City', vendorData.physicalAddress.city, 15, yPosition);
        yPosition = addField(doc, 'State/Province', vendorData.physicalAddress.state, 15, yPosition);
        yPosition = addField(doc, 'Postal Code', vendorData.physicalAddress.postalCode, 15, yPosition);
        yPosition = addField(doc, 'Country', vendorData.physicalAddress.country, 15, yPosition);
        yPosition = addField(doc, 'Landmark', vendorData.physicalAddress.landmark, 15, yPosition);
    }
    yPosition += 10;

    // Check for new page
    if (yPosition > 200) {
        doc.addPage();
        yPosition = 20;
    }

    // Add Company/Shop Image
    if (vendorData.shopCompanyImage?.url) {
        yPosition = await addImageToPDF(doc, vendorData.shopCompanyImage.url, 15, yPosition, 80, 60, 'Company/Shop Photo');
        yPosition += 5;
    }

    // Check for new page
    if (yPosition > 200) {
        doc.addPage();
        yPosition = 20;
    }

    // Add Vendor Logo
    if (vendorData.vendorLogo?.url) {
        yPosition = await addImageToPDF(doc, vendorData.vendorLogo.url, 15, yPosition, 50, 50, 'Company Logo');
        yPosition += 5;
    }

    // Check for new page
    if (yPosition > 200) {
        doc.addPage();
        yPosition = 20;
    }

    // Add Proprietor Signature
    if (vendorData.proprietorSignature?.url) {
        yPosition = await addImageToPDF(doc, vendorData.proprietorSignature.url, 15, yPosition, 60, 30, 'Proprietor Signature');
        yPosition += 5;
    }

    // Terms Acceptance - New Page
    doc.addPage();
    yPosition = 20;
    yPosition = addSectionHeader(doc, 'Terms and Conditions', yPosition);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    const acceptedText = vendorData.termsAndConditionsAccepted ? 'Yes' : 'No';
    doc.text('Terms and Conditions Accepted: ' + acceptedText, 15, yPosition);
    yPosition += 10;

    doc.setFont('helvetica', 'normal');
    const termsText = `We confirm that any action taken by the above-named representative will be binding on our company. We request you to kindly register our company as a vendor on your esteemed platform.

By signing/saving this form, we accept the Terms and Conditions, Privacy Policy, Vendor Commission and Payment Terms, Service Providers Terms and other policies currently published on Nasa Nepal.com.`;

    const wrappedTerms = doc.splitTextToSize(termsText, 180);
    doc.text(wrappedTerms, 15, yPosition);
    yPosition += wrappedTerms.length * 5 + 15;

    // Bank Authorization Text
    const bankAuthText = `We hereby authorize Nasa Nepal.com to use the above mentioned bank account details for the purpose of settlement of sales products, services, refunds, commissions, charges or any other financial transactions related to our participation in your platform.

We further confirm that the provided bank account details are true and accurate, and will take full responsibility for any discrepancy arising therefrom. Any payment made by you to the mentioned account will be deemed as a valid discharge of your financial obligations towards us.`;

    const wrappedBankAuth = doc.splitTextToSize(bankAuthText, 180);
    doc.text(wrappedBankAuth, 15, yPosition);

    // Process Documents - collect all document data
    const documentData = [];

    if (vendorData.documents && vendorData.documents.length > 0) {
        for (let i = 0; i < vendorData.documents.length; i++) {
            const document = vendorData.documents[i];
            if (document.url) {
                const result = await processDocument(document, i);
                if (result) {
                    documentData.push(result);
                }
            }
        }
    }

    // Add footer with page numbers to all pages of main document
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(150, 150, 150);
        doc.text(
            `Page ${i} of ${pageCount}`,
            15,
            287
        );
        doc.text(
            `Generated: ${new Date().toLocaleString()}`,
            195,
            287,
            { align: 'right' }
        );
    }

    // Get the main PDF as bytes
    const mainPdfBase64 = doc.output('datauristring');
    const mainPdfBytes = Uint8Array.from(atob(mainPdfBase64.split(',')[1]), c => c.charCodeAt(0));

    // If there are documents, merge everything together
    if (documentData.length > 0) {
        try {
            const mergedPdf = await PDFDocument.create();

            // Add main PDF pages
            const mainPdf = await PDFDocument.load(mainPdfBytes);
            const mainPages = await mergedPdf.copyPages(mainPdf, mainPdf.getPageIndices());
            mainPages.forEach(page => mergedPdf.addPage(page));

            // Add each document
            for (let i = 0; i < documentData.length; i++) {
                const docData = documentData[i];

                // Add separator page for the document
                const separatorPage = mergedPdf.addPage();
                const { width, height } = separatorPage.getSize();

                // Document header
                separatorPage.drawText(`Document ${i + 1}: ${docData.docType}`, {
                    x: 50,
                    y: height - 50,
                    size: 16
                });

                const verifiedText = docData.verified ? 'Yes' : 'No';
                separatorPage.drawText('Verified: ' + verifiedText, {
                    x: 50,
                    y: height - 80,
                    size: 12
                });

                // Draw separator line
                separatorPage.drawLine({
                    start: { x: 50, y: height - 95 },
                    end: { x: width - 50, y: height - 95 },
                    thickness: 1,
                    opacity: 0.5
                });

                if (docData.type === 'pdf') {
                    // Merge PDF document pages
                    const docPdf = await PDFDocument.load(docData.bytes);
                    const docPages = await mergedPdf.copyPages(docPdf, docPdf.getPageIndices());
                    docPages.forEach(page => mergedPdf.addPage(page));
                } else if (docData.type === 'image') {
                    // Add image to a new page
                    const imagePage = mergedPdf.addPage();
                    const { width: pageWidth, height: pageHeight } = imagePage.getSize();

                    // Embed the image
                    let image;
                    if (docData.base64.startsWith('data:image/png')) {
                        image = await mergedPdf.embedPng(docData.base64);
                    } else {
                        image = await mergedPdf.embedJpg(docData.base64);
                    }

                    const imageDims = image.scale(1);

                    // Calculate dimensions to fit page
                    const maxWidth = pageWidth - 100;
                    const maxHeight = pageHeight - 100;
                    const scale = Math.min(maxWidth / imageDims.width, maxHeight / imageDims.height, 1);

                    const scaledWidth = imageDims.width * scale;
                    const scaledHeight = imageDims.height * scale;

                    // Center the image
                    const x = (pageWidth - scaledWidth) / 2;
                    const y = (pageHeight - scaledHeight) / 2;

                    imagePage.drawImage(image, {
                        x,
                        y,
                        width: scaledWidth,
                        height: scaledHeight
                    });
                } else if (docData.type === 'error') {
                    // Show error message
                    separatorPage.drawText(`Error: ${docData.error || 'Unable to load document'}`, {
                        x: 50,
                        y: height - 120,
                        size: 10
                    });
                }
            }

            // Save merged PDF
            const mergedPdfBytes = await mergedPdf.save();
            const mergedPdfBlob = new Blob([mergedPdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(mergedPdfBlob);
            const link = document.createElement('a');
            link.href = url;
            const fileName = `Vendor_Profile_${vendorData.vendorName?.replace(/\s+/g, '_') || 'Application'}_${new Date().getTime()}.pdf`;
            link.download = fileName;
            link.click();
            URL.revokeObjectURL(url);

            return { success: true, fileName };
        } catch (error) {
            console.error('Error merging documents:', error);
            // Fallback to original PDF without document merging
            const fileName = `Vendor_Profile_${vendorData.vendorName?.replace(/\s+/g, '_') || 'Application'}_${new Date().getTime()}.pdf`;
            doc.save(fileName);
            return { success: true, fileName, warning: 'Some documents could not be attached' };
        }
    } else {
        // No documents to merge, save main PDF only
        const fileName = `Vendor_Profile_${vendorData.vendorName?.replace(/\s+/g, '_') || 'Application'}_${new Date().getTime()}.pdf`;
        doc.save(fileName);
        return { success: true, fileName };
    }
};