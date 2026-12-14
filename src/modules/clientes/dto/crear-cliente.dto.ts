import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class CrearClienteDto {
  @IsString()
  @ApiProperty({ example: 'Valeria Rojas', maxLength: 100 })
  @Matches(/\S/)
  @MaxLength(100)
  nombre!: string;

  @ApiProperty({ example: 'valeria@example.test', format: 'email', maxLength: 150 })
  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @IsString()
  @ApiProperty({ example: '+51955501004', maxLength: 20 })
  @Matches(/^\+?[\d -]{7,19}$/)
  telefono!: string;

  @IsString()
  @ApiProperty({ example: '90000104', minLength: 4, maxLength: 20 })
  @Matches(/^[a-zA-Z0-9-]{4,20}$/)
  documento_identidad!: string;
}
