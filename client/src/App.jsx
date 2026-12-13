import { useEffect, useState } from "react";

export default function App() {
  const [searchWord, setSearchWord] = useState("");
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const response = await fetch(
        `http://localhost:5000/api/words?search=${searchWord}`
      );

      const result = await response.json();
      setData(result);
    };

    fetchData();
  }, [searchWord]);

  const speakWord = (word) => {
    const speech = new SpeechSynthesisUtterance(word.english);
    speech.lang = "en-US";
    window.speechSynthesis.speak(speech);
  };

  return (
    <div style={{ maxWidth: "900px", margin: "40px auto" }}>
      <h2>Dictionary Search</h2>

      <input
        type="text"
        placeholder="Search for a word..."
        value={searchWord}
        onChange={(e) => setSearchWord(e.target.value)}
        style={{ padding: "10px", width: "95%" }}
      />

      <p>You searched for: {searchWord}</p>

      <table
        width="100%"
        border="1"
        cellPadding="10"
        style={{ borderCollapse: "collapse" }}
      >
        <thead>
          <tr>
            <th>Falam</th>
            <th>English</th>
            <th>Listen</th>
          </tr>
        </thead>

        <tbody>
          {data.map((word, index) => (
            <tr key={index}>
              <td>{word.falam}</td>
              <td>{word.english}</td>
              <td>
                <button onClick={() => speakWord(word)}>
                  🔊
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}