import { CREDITS } from "../utils/credits";
import "../styles/Credits.css";

function Credits() {
  return (
    <div className="credits-page">
      <header className="page-header">
        <h1>Photo Credits</h1>
        <p>The dish photos come from Wikimedia Commons. They were cropped and resized. Thank you to the authors!</p>
      </header>
      <section className="section container">
        <ul className="credits">
          {CREDITS.map((photo) => (
            <li key={photo.dish}>
              <strong>{photo.dish}</strong>
              <span>{photo.author}</span>
              <span>
                <a href={photo.source} target="_blank" rel="noreferrer">Original photo</a>
                {" · "}
                {photo.licenseUrl
                  ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>
                  : photo.license}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default Credits;
