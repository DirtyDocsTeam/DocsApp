import { graphql, numericId, record } from "./graphql";

export async function createTheme(name: string, format: "A4" | "A5") {
  const size = format === "A4" ? { width: 210, height: 297 } : { width: 148, height: 210 };
  const data = await graphql(`mutation CreateTheme($name: String!, $width: Float!, $height: Float!) {
    createTheme(name: $name, isPublic: false, parameters: { page: {
      pageOrientation: PORTRAIT,
      pageSize: { width: $width, height: $height, widthMeasure: MM, heightMeasure: MM },
      border: { left: 30, right: 15, top: 20, bottom: 20,
        leftMeasure: MM, rightMeasure: MM, topMeasure: MM, bottomMeasure: MM }
    } }) { id name }
  }`, { name, ...size });
  return numericId(record(data.createTheme).id);
}

export async function changeMembership(collection: string, theme: string, add: boolean) {
  const operation = add ? "addThemeToCollection" : "removeThemeFromCollection";
  const data = await graphql(`mutation Membership {
    ${operation}(collectionId: ${numericId(collection)}, themeId: ${numericId(theme)})
  }`);
  if (data[operation] !== true) throw new Error("Cannot change collection");
}
