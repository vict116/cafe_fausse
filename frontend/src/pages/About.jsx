// FR-10, FR-11. Founder bios are placeholders: the SRS gives names and roles only.
const FOUNDERS = [
  { name: "Antonio Rossi", role: "Chef and co-founder", bio: "I raise my own goats, sheep and chickens. I have a farm in the countryside and can ensure the highest quality local ingredients for our dishes." },
  { name: "Maria Lopez", role: "Restaurateur and co-founder", bio: "I used to work in a Michelin-starred restaurant and bring that experience to our kitchen. I used to partner with Chef Gordon Ramsay." },
];

export default function About() {
  return (
    <div className="page narrow">
      {/* FR-10: Include a brief history of the restaurant, its mission, and its founders. */}
      <h1>About Café Fausse</h1>
      <p className="lede">
        Founded in 2010 by Chef Antonio Rossi and restaurateur Maria Lopez, Café Fausse blends traditional
        Italian flavors with modern culinary innovation. Our mission is to provide an unforgettable dining
        experience that reflects both quality and creativity.
      </p>

      <h2>What we stand for</h2>
      <p>
        An unforgettable evening, excellent food, and locally sourced ingredients, in every dish we serve.
      </p>
      {/* FR-11: Include biographies of the founders and information on the restaurants commitment to unforgettable dining, excellent food and locally sourced ingredients */}
      <h2>Our founders</h2>
      <div className="founders">
        {FOUNDERS.map((f) => (
          <article key={f.name}>
            <h3>{f.name}</h3>
            <p className="role">{f.role}</p>
            <p>{f.bio}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
