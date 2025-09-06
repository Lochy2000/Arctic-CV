/**
 * PDF Exporter Module
 * Converts HTML CV to downloadable PDF
 */

class PDFExporter {
  constructor() {
    this.defaultOptions = {
      margin: 0,
      filename: 'my-cv.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        letterRendering: true,
        logging: false
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait' 
      },
      pagebreak: { mode: 'avoid-all' }
    };
  }

  /**
   * Initialize the PDF export library
   * This loads html2pdf.js dynamically
   */
  async init() {
    if (typeof html2pdf !== 'undefined') {
      return true;
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = () => resolve(true);
      script.onerror = () => reject(new Error('Failed to load html2pdf.js'));
      document.head.appendChild(script);
    });
  }

  /**
   * Export HTML content to PDF
   * @param {string} htmlContent - The HTML string to convert
   * @param {string} filename - Optional filename for the PDF
   * @returns {Promise<Blob>} - The PDF as a Blob
   */
  async exportToPDF(htmlContent, filename = 'cv.pdf') {
    try {
      await this.init();

      // Create a temporary container
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '210mm';
      container.style.minHeight = '297mm';
      container.innerHTML = htmlContent;
      document.body.appendChild(container);

      // Configure options
      const options = {
        ...this.defaultOptions,
        filename: filename
      };

      // Generate PDF
      const pdf = await html2pdf()
        .from(container)
        .set(options)
        .outputPdf('blob');

      // Clean up
      document.body.removeChild(container);

      return pdf;
    } catch (error) {
      console.error('PDF export error:', error);
      throw error;
    }
  }

  /**
   * Download the PDF directly
   * @param {string} htmlContent - The HTML string to convert
   * @param {string} filename - Optional filename for the PDF
   */
  async downloadPDF(htmlContent, filename = 'cv.pdf') {
    try {
      await this.init();

      // Create a temporary container
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '210mm';
      container.style.minHeight = '297mm';
      container.innerHTML = htmlContent;
      document.body.appendChild(container);

      // Configure options
      const options = {
        ...this.defaultOptions,
        filename: filename
      };

      // Generate and download PDF
      await html2pdf()
        .from(container)
        .set(options)
        .save();

      // Clean up
      document.body.removeChild(container);

      return true;
    } catch (error) {
      console.error('PDF download error:', error);
      throw error;
    }
  }

  /**
   * Generate a preview URL for the PDF
   * @param {string} htmlContent - The HTML string to convert
   * @returns {Promise<string>} - Data URL of the PDF
   */
  async generatePreview(htmlContent) {
    try {
      const pdfBlob = await this.exportToPDF(htmlContent);
      return URL.createObjectURL(pdfBlob);
    } catch (error) {
      console.error('Preview generation error:', error);
      throw error;
    }
  }

  /**
   * Alternative method using browser's print functionality
   * @param {string} htmlContent - The HTML string to print
   */
  printToPDF(htmlContent) {
    const printWindow = window.open('', '_blank');
    
    if (printWindow) {
      printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>CV Print Preview</title>
  <style>
    @media print {
      body { margin: 0; }
      @page { size: A4; margin: 0; }
    }
  </style>
</head>
<body>
  ${htmlContent}
  <script>
    window.onload = function() {
      window.print();
      window.onafterprint = function() {
        window.close();
      }
    }
  </script>
</body>
</html>
      `);
      printWindow.document.close();
    }
  }

  /**
   * Check if the browser supports required features
   */
  checkBrowserSupport() {
    const hasCanvas = !!document.createElement('canvas').getContext;
    const hasBlob = 'Blob' in window;
    const hasURL = 'URL' in window && 'createObjectURL' in URL;
    
    return {
      supported: hasCanvas && hasBlob && hasURL,
      canvas: hasCanvas,
      blob: hasBlob,
      url: hasURL
    };
  }

  /**
   * Generate filename based on CV data
   * @param {Object} cvData - The CV data object
   * @returns {string} - Generated filename
   */
  generateFilename(cvData) {
    if (cvData && cvData.personal && cvData.personal.name) {
      const name = cvData.personal.name.toLowerCase().replace(/\s+/g, '-');
      const date = new Date().toISOString().split('T')[0];
      return `${name}-cv-${date}.pdf`;
    }
    return 'my-cv.pdf';
  }
}

// Export for use in main.js
window.PDFExporter = PDFExporter;