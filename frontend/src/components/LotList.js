function LotList({ lots }) {
  return (
    <div>
      <h2>Tracked Batches</h2>

      {lots.length === 0 && <p>No lots available</p>}

      {lots.map(lot => (
        <div
          key={lot._id}
          style={{
            border: "1px solid #ddd",
            margin: "10px",
            padding: "10px",
          }}
        >
          <p><strong>Product:</strong> {lot.product.name}</p>
          <p><strong>Quantity:</strong> {lot.quantity}</p>
          <p><strong>Blockchain Hash:</strong> {lot.blockchainHash}</p>
        </div>
      ))}
    </div>
  );
}

export default LotList;
