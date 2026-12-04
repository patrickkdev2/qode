exports.handler = async (event) => {
  const apiToken = process.env.ONIPAY_TOKEN;
  const baseUrl = "https://onipaybot.com.br/api/v1";

  if (!apiToken) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Variável ONIPAY_TOKEN não configurada na Netlify." }),
    };
  }

  // Consulta de status (GET ?id=...)
  if (event.httpMethod === "GET") {
    const txId = event.queryStringParameters && event.queryStringParameters.id;
    if (!txId) {
      return { statusCode: 400, body: JSON.stringify({ error: "ID da cobrança ausente." }) };
    }

    try {
      const statusRes = await fetch(`${baseUrl}/pix/${encodeURIComponent(txId)}`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "x-api-key": apiToken,
        },
      });
      const statusData = await statusRes.json();
      return {
        statusCode: statusRes.status,
        body: JSON.stringify({ ok: statusRes.ok, raw: statusData }),
      };
    } catch (err) {
      return { statusCode: 500, body: JSON.stringify({ error: "Erro ao consultar status." }) };
    }
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Método não permitido." }) };
  }

  try {
    const { nome, email, telefone, quantidade, valorTotal } = JSON.parse(event.body || "{}");

    if (!nome || !email || !telefone || !quantidade || !valorTotal) {
      return { statusCode: 400, body: JSON.stringify({ error: "Dados incompletos." }) };
    }

    // Ajuste o caminho (/pix) e os campos do body conforme a documentação do OniPayBot
    const response = await fetch(`${baseUrl}/pix`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiToken}`,
        "x-api-key": apiToken,
      },
      body: JSON.stringify({
        amount: Number(valorTotal),
        description: `Sorteio PS5 + GTA VI + iPhone 15 (${quantidade} cotas)`,
        customer: {
          name: nome,
          email: email,
          phone: telefone,
        },
      }),
    });

    const data = await response.json();
    return {
      statusCode: response.status,
      body: JSON.stringify({ ok: response.ok, raw: data }),
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: "Erro ao gerar PIX na API." }) };
  }
};