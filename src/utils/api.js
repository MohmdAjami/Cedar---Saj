// The address of the backend. On GitHub Pages it comes from the
// REACT_APP_API_URL variable, on our computers it is localhost.
export const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

// The third (or second) parameter of axios: sends the token of the logged-in user
export function withToken(user) {
  return { headers: { Authorization: user.token } };
}

// The message sent by the API, or a general one if the server did not answer
export function errorMessage(err, fallback) {
  return err.response?.data?.error || fallback;
}

// Uploaded images arrive as base64, the photos of the project are in the public folder
export function imageUrl(image) {
  if (!image) return `${process.env.PUBLIC_URL}/favicon.svg`;
  if (image.startsWith("data:")) return image;
  return `${process.env.PUBLIC_URL}/${image}`;
}
