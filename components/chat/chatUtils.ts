export function getOneWordStatus(userText: string): string {
  const lower = userText.toLowerCase();
  if (lower.includes('vendi') || lower.includes('venda') || lower.includes('vender') || lower.includes('compra')) {
    return 'Registando...';
  }
  if (lower.includes('gastei') || lower.includes('despesa') || lower.includes('pagar') || lower.includes('paguei') || lower.includes('custo')) {
    return 'Registando...';
  }
  if (lower.includes('dívida') || lower.includes('divida') || lower.includes('cobrar') || lower.includes('deve')) {
    return 'Registando...';
  }
  if (lower.includes('produto') || lower.includes('estoque') || lower.includes('cadastrar') || lower.includes('adicionar') || lower.includes('repor')) {
    return 'Cadastrando...';
  }
  if (lower.includes('relatório') || lower.includes('resumo') || lower.includes('lucro') || lower.includes('balanço') || lower.includes('analisa')) {
    return 'Analisando...';
  }
  if (lower.includes('calcular') || lower.includes('quanto') || lower.includes('soma') || lower.includes('total')) {
    return 'Calculando...';
  }
  if (lower.includes('ajuda') || lower.includes('como') || lower.includes('o que') || lower.includes('qual')) {
    return 'Respondendo...';
  }
  return 'Processando...';
}

export function fileToDataUri(
  file: File
): Promise<{ mimeType: string; data: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const readRawFile = () => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const [header, data] = result.split(',');
        const mimeType = header.match(/:(.*?);/)?.[1] || file.type || 'image/jpeg';
        resolve({ mimeType, data, previewUrl: result });
      };
      reader.onerror = (error) => reject(error);
    };

    if (file.type.startsWith('image/')) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 1024;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          const [, data] = dataUrl.split(',');
          resolve({ mimeType: 'image/jpeg', data, previewUrl: dataUrl });
          return;
        }
        readRawFile();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        readRawFile();
      };
      img.src = url;
    } else {
      readRawFile();
    }
  });
}
