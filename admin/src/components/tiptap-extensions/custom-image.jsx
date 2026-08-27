// extensions/custom-image.js
import { Image } from "@tiptap/extension-image";

export const CustomImage = Image.extend({
  name: "image",

  addAttributes() {
    return {
      ...this.parent?.(),
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
      publicId: {
        default: null,
      },
      resourceType: {
        default: "image",
      },
      width: {
        default: null,
      },
      height: {
        default: null,
      },
    };
  },

  renderHTML({ HTMLAttributes }) {
    return ["img", HTMLAttributes];
  },

  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (dom) => {
          const src = dom.getAttribute("src");
          const alt = dom.getAttribute("alt");
          const title = dom.getAttribute("title");
          const publicId =
            dom.getAttribute("data-public-id") || dom.getAttribute("publicId");
          const resourceType =
            dom.getAttribute("data-resource-type") ||
            dom.getAttribute("resourceType") ||
            "image";
          const width = dom.getAttribute("width");
          const height = dom.getAttribute("height");

          return {
            src,
            alt,
            title,
            publicId,
            resourceType,
            width: width ? parseInt(width) : null,
            height: height ? parseInt(height) : null,
          };
        },
      },
    ];
  },
});
