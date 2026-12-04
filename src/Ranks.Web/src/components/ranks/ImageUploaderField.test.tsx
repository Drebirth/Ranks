import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ImageUploaderField } from './ImageUploaderField';

describe('ImageUploaderField', () => {
  it('hides URL input and allows form submission when value is an uploaded /uploads/ path', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());

    render(
      <form onSubmit={onSubmit}>
        <ImageUploaderField
          label="Capa do Rank"
          value="/uploads/2026/12/test.png"
          onChange={vi.fn()}
        />
        <button type="submit">Salvar</button>
      </form>,
    );

    expect(screen.queryByPlaceholderText('https://...')).not.toBeInTheDocument();
    expect(screen.getByAltText('Pré-visualização')).toHaveAttribute('src', '/uploads/2026/12/test.png');
    expect(screen.getByText('Imagem enviada — clique ou arraste para trocar')).toBeInTheDocument();

    fireEvent.submit(screen.getByRole('button', { name: 'Salvar' }).closest('form')!);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders optional text URL input (not required, not type="url") when no image is uploaded', () => {
    render(
      <ImageUploaderField
        label="Capa do Rank"
        value=""
        onChange={vi.fn()}
      />,
    );

    const input = screen.getByPlaceholderText('https://...');
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveAttribute('inputmode', 'url');
    expect(input).not.toBeRequired();
  });
});
