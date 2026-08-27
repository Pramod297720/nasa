import React, { useState } from "react";
import { pdfjs, Document, Page } from "react-pdf";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

const PDFViewer = ({ pdf }) => {
  const [numPages, setNumPages] = useState();

  function onDocumentLoadSuccess({ numPages }) {
    setNumPages(numPages);
  }

  // Responsive width: max 900px, but scale down for smaller screens

  // Use a ref to get container width for responsive Page rendering
  const containerRef = React.useRef(null);
  const [containerWidth, setContainerWidth] = useState(900);

  React.useEffect(() => {
    function updateWidth() {
      if (containerRef.current) {
        const vw = window.innerWidth;
        if (vw < 600) {
          setContainerWidth(containerRef.current.offsetWidth);
        } else {
          setContainerWidth(Math.min(containerRef.current.offsetWidth, 900));
        }
      }
    }
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  return (
    <div className="w-full flex justify-center">
      <div
        ref={containerRef}
        className="w-full border border-gray-600 rounded-lg bg-white shadow-sm"
        style={{
          marginTop: "2rem",
          maxHeight: "80vh",
          overflowY: "auto",
          overflowX: "auto",
          maxWidth: window.innerWidth < 600 ? "100vw" : "900px",
        }}
      >
        <Document file={pdf} onLoadSuccess={onDocumentLoadSuccess}>
          {numPages &&
            Array.from({ length: numPages }, (_, index) => (
              <Page
                key={`page_${index + 1}`}
                pageNumber={index + 1}
                width={containerWidth}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="mx-auto h-auto"
              />
            ))}
        </Document>
      </div>
    </div>
  );
};

export default PDFViewer;
